import { Injectable, Logger } from '@nestjs/common';
import { redisClient } from '../config/redis.config';

@Injectable()
export class CacheService {
    private readonly logger = new Logger(CacheService.name);

    /**
     * Get value from cache
     */
    async get<T>(key: string): Promise<T | null> {
        try {
            const value = await redisClient.get(key);
            if (!value) return null;

            return JSON.parse(value) as T;
        } catch (error) {
            this.logger.error(`Cache GET error for key ${key}:`, error);
            return null;
        }
    }

    /**
     * Set value in cache with TTL
     */
    async set(key: string, value: any, ttl?: number): Promise<boolean> {
        try {
            const serialized = JSON.stringify(value);

            if (ttl) {
                await redisClient.setEx(key, ttl, serialized);
            } else {
                await redisClient.set(key, serialized);
            }

            return true;
        } catch (error) {
            this.logger.error(`Cache SET error for key ${key}:`, error);
            return false;
        }
    }

    /**
     * Delete key from cache
     */
    async delete(key: string): Promise<boolean> {
        try {
            await redisClient.del(key);
            return true;
        } catch (error) {
            this.logger.error(`Cache DELETE error for key ${key}:`, error);
            return false;
        }
    }

    /**
     * Delete multiple keys matching pattern
     */
    async deletePattern(pattern: string): Promise<number> {
        try {
            const keys = await redisClient.keys(pattern);
            if (keys.length === 0) return 0;

            await redisClient.del(keys);
            return keys.length;
        } catch (error) {
            this.logger.error(`Cache DELETE PATTERN error for pattern ${pattern}:`, error);
            return 0;
        }
    }

    /**
     * Check if key exists
     */
    async exists(key: string): Promise<boolean> {
        try {
            const result = await redisClient.exists(key);
            return result === 1;
        } catch (error) {
            this.logger.error(`Cache EXISTS error for key ${key}:`, error);
            return false;
        }
    }

    /**
     * Increment value (for counters)
     */
    async increment(key: string, amount: number = 1): Promise<number> {
        try {
            return await redisClient.incrBy(key, amount);
        } catch (error) {
            this.logger.error(`Cache INCREMENT error for key ${key}:`, error);
            return 0;
        }
    }

    /**
     * Set expiration on existing key
     */
    async expire(key: string, ttl: number): Promise<boolean> {
        try {
            await redisClient.expire(key, ttl);
            return true;
        } catch (error) {
            this.logger.error(`Cache EXPIRE error for key ${key}:`, error);
            return false;
        }
    }

    /**
     * Get or set pattern (cache-aside)
     */
    async getOrSet<T>(
        key: string,
        fetchFn: () => Promise<T>,
        ttl?: number,
    ): Promise<T> {
        // Try to get from cache
        const cached = await this.get<T>(key);
        if (cached !== null) {
            this.logger.debug(`Cache HIT for key ${key}`);
            return cached;
        }

        // Cache miss - fetch data
        this.logger.debug(`Cache MISS for key ${key}`);
        const data = await fetchFn();

        // Store in cache
        await this.set(key, data, ttl);

        return data;
    }

    /**
     * Warm cache with data
     */
    async warmCache(key: string, value: any, ttl?: number): Promise<void> {
        this.logger.log(`Warming cache for key ${key}`);
        await this.set(key, value, ttl);
    }

    /**
     * Clear all cache (use with caution!)
     */
    async flushAll(): Promise<boolean> {
        try {
            await redisClient.flushDb();
            this.logger.warn('Cache flushed completely');
            return true;
        } catch (error) {
            this.logger.error('Cache FLUSH error:', error);
            return false;
        }
    }

    /**
     * Get cache statistics
     */
    async getStats(): Promise<{
        keys: number;
        memory: string;
        hits: number;
        misses: number;
    }> {
        try {
            const info = await redisClient.info('stats');
            const dbSize = await redisClient.dbSize();

            // Parse stats from info string
            const hitsMatch = info.match(/keyspace_hits:(\d+)/);
            const missesMatch = info.match(/keyspace_misses:(\d+)/);

            return {
                keys: dbSize,
                memory: 'N/A', // Would need INFO memory command
                hits: hitsMatch ? parseInt(hitsMatch[1]) : 0,
                misses: missesMatch ? parseInt(missesMatch[1]) : 0,
            };
        } catch (error) {
            this.logger.error('Error getting cache stats:', error);
            return { keys: 0, memory: 'N/A', hits: 0, misses: 0 };
        }
    }
}
