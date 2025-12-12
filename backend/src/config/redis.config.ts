import { createClient } from 'redis';
import { Logger } from '@nestjs/common';

const logger = new Logger('RedisConfig');

export const redisClient = createClient({
    socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT) || 6379,
    },
    password: process.env.REDIS_PASSWORD,
    database: parseInt(process.env.REDIS_DB) || 0,
});

redisClient.on('error', (err) => logger.error('Redis Client Error', err));
redisClient.on('connect', () => logger.log('Redis Client Connected'));
redisClient.on('ready', () => logger.log('Redis Client Ready'));

export const connectRedis = async () => {
    try {
        await redisClient.connect();
        logger.log('Redis connection established successfully');
    } catch (error) {
        logger.error('Failed to connect to Redis:', error);
        throw error;
    }
};

// Cache key prefixes for organization
export const CacheKeys = {
    LEADERBOARD_GLOBAL: 'leaderboard:global',
    LEADERBOARD_CITY: (city: string) => `leaderboard:city:${city}`,
    PLAYER_STATS: (playerId: string) => `player:stats:${playerId}`,
    PLAYER_TERRITORIES: (playerId: string) => `player:territories:${playerId}`,
    TERRITORY_AREA: (bounds: string) => `territory:area:${bounds}`,
    PLAYER_RANK: (playerId: string) => `player:rank:${playerId}`,
    NEARBY_PLAYERS: (lat: number, lng: number) => `nearby:${lat.toFixed(3)}:${lng.toFixed(3)}`,
    ACHIEVEMENTS: (playerId: string) => `achievements:${playerId}`,
    DAILY_REWARD: (playerId: string) => `daily:reward:${playerId}`,
};

// Cache TTL (Time To Live) in seconds
export const CacheTTL = {
    LEADERBOARD: 300, // 5 minutes
    PLAYER_STATS: 30, // 30 seconds
    TERRITORIES: 60, // 1 minute
    NEARBY_PLAYERS: 10, // 10 seconds
    ACHIEVEMENTS: 600, // 10 minutes
    DAILY_REWARD: 86400, // 24 hours
};
