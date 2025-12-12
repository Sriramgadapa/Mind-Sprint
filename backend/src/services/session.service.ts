import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../entities/player.entity';
import { redisClient } from '../config/redis.config';
import { LoggerService } from './logger.service';

interface RefreshToken {
    token: string;
    playerId: string;
    expiresAt: Date;
    deviceId?: string;
}

@Injectable()
export class SessionService {
    private readonly REFRESH_TOKEN_TTL = 7 * 24 * 60 * 60; // 7 days in seconds
    private readonly MAX_SESSIONS_PER_USER = 5;

    constructor(
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
        private logger: LoggerService,
    ) { }

    /**
     * Create a new session
     */
    async createSession(
        playerId: string,
        refreshToken: string,
        deviceId?: string,
    ): Promise<void> {
        const key = `session:${playerId}:${refreshToken}`;
        const sessionData = {
            playerId,
            refreshToken,
            deviceId,
            createdAt: new Date().toISOString(),
        };

        await redisClient.setEx(
            key,
            this.REFRESH_TOKEN_TTL,
            JSON.stringify(sessionData),
        );

        // Track active sessions
        await redisClient.sAdd(`sessions:${playerId}`, refreshToken);

        // Limit concurrent sessions
        await this.enforceSessionLimit(playerId);

        this.logger.log(`Session created for player ${playerId}`, 'SessionService');
    }

    /**
     * Validate session
     */
    async validateSession(refreshToken: string): Promise<string | null> {
        // Find session by scanning all users (in production, use a reverse index)
        const keys = await redisClient.keys(`session:*:${refreshToken}`);

        if (keys.length === 0) {
            return null;
        }

        const sessionData = await redisClient.get(keys[0]);
        if (!sessionData) {
            return null;
        }

        const session = JSON.parse(sessionData);
        return session.playerId;
    }

    /**
     * Invalidate session (logout)
     */
    async invalidateSession(playerId: string, refreshToken: string): Promise<void> {
        const key = `session:${playerId}:${refreshToken}`;
        await redisClient.del(key);
        await redisClient.sRem(`sessions:${playerId}`, refreshToken);

        this.logger.log(`Session invalidated for player ${playerId}`, 'SessionService');
    }

    /**
     * Invalidate all sessions for a user
     */
    async invalidateAllSessions(playerId: string): Promise<void> {
        const sessions = await redisClient.sMembers(`sessions:${playerId}`);

        for (const token of sessions) {
            await redisClient.del(`session:${playerId}:${token}`);
        }

        await redisClient.del(`sessions:${playerId}`);

        this.logger.log(`All sessions invalidated for player ${playerId}`, 'SessionService');
    }

    /**
     * Get active sessions for a user
     */
    async getActiveSessions(playerId: string): Promise<any[]> {
        const tokens = await redisClient.sMembers(`sessions:${playerId}`);
        const sessions = [];

        for (const token of tokens) {
            const key = `session:${playerId}:${token}`;
            const data = await redisClient.get(key);

            if (data) {
                sessions.push(JSON.parse(data));
            }
        }

        return sessions;
    }

    /**
     * Enforce maximum session limit
     */
    private async enforceSessionLimit(playerId: string): Promise<void> {
        const sessions = await redisClient.sMembers(`sessions:${playerId}`);

        if (sessions.length > this.MAX_SESSIONS_PER_USER) {
            // Remove oldest sessions
            const toRemove = sessions.length - this.MAX_SESSIONS_PER_USER;
            const oldestSessions = sessions.slice(0, toRemove);

            for (const token of oldestSessions) {
                await this.invalidateSession(playerId, token);
            }

            this.logger.warn(
                `Enforced session limit for player ${playerId}, removed ${toRemove} sessions`,
                'SessionService',
            );
        }
    }

    /**
     * Track login attempt
     */
    async trackLoginAttempt(identifier: string, success: boolean): Promise<boolean> {
        const key = `login:attempts:${identifier}`;
        const maxAttempts = 5;
        const windowSeconds = 300; // 5 minutes

        if (!success) {
            const attempts = await redisClient.incr(key);

            if (attempts === 1) {
                await redisClient.expire(key, windowSeconds);
            }

            if (attempts >= maxAttempts) {
                this.logger.logSecurity('Max login attempts exceeded', undefined, {
                    identifier,
                    attempts,
                });
                return false; // Account locked
            }
        } else {
            // Clear attempts on successful login
            await redisClient.del(key);
        }

        return true;
    }

    /**
     * Check if account is locked
     */
    async isAccountLocked(identifier: string): Promise<boolean> {
        const key = `login:attempts:${identifier}`;
        const attempts = await redisClient.get(key);

        return attempts ? parseInt(attempts) >= 5 : false;
    }
}
