import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { redisClient } from '../config/redis.config';
import { RateLimitError } from './error-handler.middleware';

interface RateLimitConfig {
    windowMs: number; // Time window in milliseconds
    maxRequests: number; // Max requests per window
}

@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
    private configs: Map<string, RateLimitConfig> = new Map([
        // General API endpoints
        ['default', { windowMs: 60000, maxRequests: 100 }], // 100 req/min

        // Authentication endpoints (stricter)
        ['/api/v1/auth/login', { windowMs: 60000, maxRequests: 10 }], // 10 req/min
        ['/api/v1/auth/register', { windowMs: 60000, maxRequests: 5 }], // 5 req/min

        // GPS submission (moderate)
        ['/api/v1/locations', { windowMs: 60000, maxRequests: 60 }], // 60 req/min

        // Leaderboard (cached, can be higher)
        ['/api/v1/leaderboard', { windowMs: 60000, maxRequests: 200 }], // 200 req/min

        // AI endpoints (resource intensive)
        ['/api/v1/ai', { windowMs: 60000, maxRequests: 20 }], // 20 req/min
    ]);

    async use(req: Request, res: Response, next: NextFunction) {
        try {
            // Get client identifier (IP or user ID)
            const identifier = this.getIdentifier(req);

            // Get rate limit config for this endpoint
            const config = this.getConfig(req.path);

            // Create Redis key
            const key = `ratelimit:${identifier}:${req.path}`;

            // Get current count
            const current = await redisClient.get(key);
            const count = current ? parseInt(current) : 0;

            // Check if limit exceeded
            if (count >= config.maxRequests) {
                throw new RateLimitError(
                    `Rate limit exceeded. Maximum ${config.maxRequests} requests per ${config.windowMs / 1000} seconds`,
                );
            }

            // Increment counter
            if (count === 0) {
                // First request in window - set with expiry
                await redisClient.setEx(
                    key,
                    Math.ceil(config.windowMs / 1000),
                    '1',
                );
            } else {
                // Increment existing counter
                await redisClient.incr(key);
            }

            // Set rate limit headers
            const remaining = config.maxRequests - count - 1;
            const resetTime = await redisClient.ttl(key);

            res.setHeader('X-RateLimit-Limit', config.maxRequests.toString());
            res.setHeader('X-RateLimit-Remaining', Math.max(0, remaining).toString());
            res.setHeader('X-RateLimit-Reset', (Date.now() + resetTime * 1000).toString());

            next();
        } catch (error) {
            if (error instanceof RateLimitError) {
                throw error;
            }
            // If Redis fails, allow request to proceed (fail open)
            console.error('Rate limit middleware error:', error);
            next();
        }
    }

    private getIdentifier(req: Request): string {
        // Use user ID if authenticated, otherwise use IP
        const userId = (req as any).user?.id;
        if (userId) {
            return `user:${userId}`;
        }

        // Get IP from various headers (for proxies/load balancers)
        const ip =
            req.headers['x-forwarded-for'] ||
            req.headers['x-real-ip'] ||
            req.socket.remoteAddress ||
            'unknown';

        return `ip:${ip}`;
    }

    private getConfig(path: string): RateLimitConfig {
        // Find matching config
        for (const [pattern, config] of this.configs.entries()) {
            if (path.startsWith(pattern)) {
                return config;
            }
        }

        // Return default config
        return this.configs.get('default')!;
    }
}
