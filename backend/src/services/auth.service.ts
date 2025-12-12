import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../entities/player.entity';
import { JwtService } from '@nestjs/jwt';
import { SessionService } from './session.service';
import { LoggerService } from './logger.service';
import { ConflictError, UnauthorizedError } from '../middleware/error-handler.middleware';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';

interface AuthTokens {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
}

interface LoginResponse {
    player: Omit<Player, 'passwordHash'>;
    tokens: AuthTokens;
}

@Injectable()
export class AuthService {
    constructor(
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
        private jwtService: JwtService,
        private sessionService: SessionService,
        private logger: LoggerService,
    ) { }

    async register(username: string, email: string, password: string): Promise<LoginResponse> {
        // Check if user exists
        const existingUser = await this.playerRepo.findOne({
            where: [{ username }, { email }],
        });

        if (existingUser) {
            throw new ConflictError('Username or email already exists');
        }

        // Validate password strength
        this.validatePassword(password);

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Create player
        const player = this.playerRepo.create({
            username,
            email,
            passwordHash,
            displayName: username,
            trustScore: 50,
        });

        const savedPlayer = await this.playerRepo.save(player);

        this.logger.log(`New player registered: ${username}`, 'AuthService');

        // Generate tokens
        const tokens = await this.generateTokens(savedPlayer);

        // Remove password hash from response
        const { passwordHash: _, ...playerData } = savedPlayer;

        return {
            player: playerData,
            tokens,
        };
    }

    async login(username: string, password: string, deviceId?: string): Promise<LoginResponse> {
        // Check if account is locked
        const isLocked = await this.sessionService.isAccountLocked(username);
        if (isLocked) {
            throw new UnauthorizedError('Account temporarily locked due to multiple failed login attempts');
        }

        // Find player
        const player = await this.playerRepo.findOne({ where: { username } });

        if (!player) {
            await this.sessionService.trackLoginAttempt(username, false);
            throw new UnauthorizedError('Invalid credentials');
        }

        // Verify password
        const isValid = await bcrypt.compare(password, player.passwordHash);

        if (!isValid) {
            await this.sessionService.trackLoginAttempt(username, false);
            this.logger.logSecurity('Failed login attempt', player.id, { username });
            throw new UnauthorizedError('Invalid credentials');
        }

        // Track successful login
        await this.sessionService.trackLoginAttempt(username, true);

        // Update last active
        player.lastActive = new Date();
        await this.playerRepo.save(player);

        this.logger.log(`Player logged in: ${username}`, 'AuthService');

        // Generate tokens
        const tokens = await this.generateTokens(player, deviceId);

        // Remove password hash from response
        const { passwordHash: _, ...playerData } = player;

        return {
            player: playerData,
            tokens,
        };
    }

    async refreshTokens(refreshToken: string): Promise<AuthTokens> {
        // Validate refresh token
        const playerId = await this.sessionService.validateSession(refreshToken);

        if (!playerId) {
            throw new UnauthorizedError('Invalid refresh token');
        }

        // Get player
        const player = await this.playerRepo.findOne({ where: { id: playerId } });

        if (!player) {
            throw new UnauthorizedError('Player not found');
        }

        // Invalidate old refresh token
        await this.sessionService.invalidateSession(playerId, refreshToken);

        // Generate new tokens
        return await this.generateTokens(player);
    }

    async logout(playerId: string, refreshToken: string): Promise<void> {
        await this.sessionService.invalidateSession(playerId, refreshToken);
        this.logger.log(`Player logged out: ${playerId}`, 'AuthService');
    }

    async logoutAll(playerId: string): Promise<void> {
        await this.sessionService.invalidateAllSessions(playerId);
        this.logger.log(`All sessions invalidated for player: ${playerId}`, 'AuthService');
    }

    async getPlayer(id: string): Promise<Omit<Player, 'passwordHash'>> {
        const player = await this.playerRepo.findOne({ where: { id } });

        if (!player) {
            throw new UnauthorizedError('Player not found');
        }

        const { passwordHash: _, ...playerData } = player;
        return playerData;
    }

    async changePassword(playerId: string, oldPassword: string, newPassword: string): Promise<void> {
        const player = await this.playerRepo.findOne({ where: { id: playerId } });

        if (!player) {
            throw new UnauthorizedError('Player not found');
        }

        // Verify old password
        const isValid = await bcrypt.compare(oldPassword, player.passwordHash);

        if (!isValid) {
            throw new UnauthorizedError('Invalid current password');
        }

        // Validate new password
        this.validatePassword(newPassword);

        // Hash new password
        player.passwordHash = await bcrypt.hash(newPassword, 12);
        await this.playerRepo.save(player);

        // Invalidate all sessions (force re-login)
        await this.sessionService.invalidateAllSessions(playerId);

        this.logger.logSecurity('Password changed', playerId);
    }

    private async generateTokens(player: Player, deviceId?: string): Promise<AuthTokens> {
        const payload = {
            sub: player.id,
            email: player.email,
            username: player.username,
        };

        // Generate access token (15 minutes)
        const accessToken = this.jwtService.sign(payload, {
            expiresIn: '15m',
        });

        // Generate refresh token (7 days)
        const refreshToken = randomBytes(32).toString('hex');

        // Store refresh token in session
        await this.sessionService.createSession(player.id, refreshToken, deviceId);

        return {
            accessToken,
            refreshToken,
            expiresIn: 900, // 15 minutes in seconds
        };
    }

    private validatePassword(password: string): void {
        if (password.length < 8) {
            throw new ConflictError('Password must be at least 8 characters long');
        }

        // Add more password validation rules as needed
        const hasUpperCase = /[A-Z]/.test(password);
        const hasLowerCase = /[a-z]/.test(password);
        const hasNumber = /[0-9]/.test(password);

        if (!hasUpperCase || !hasLowerCase || !hasNumber) {
            throw new ConflictError('Password must contain uppercase, lowercase, and numbers');
        }
    }
}
