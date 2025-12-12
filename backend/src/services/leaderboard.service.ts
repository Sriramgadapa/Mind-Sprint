import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cell, CellStatus } from '../entities/cell.entity';
import { Player } from '../entities/player.entity';
import { CacheService } from './cache.service';
import { CacheKeys, CacheTTL } from '../config/redis.config';
import { LoggerService } from './logger.service';

interface LeaderboardEntry {
    playerId: string;
    username: string;
    displayName: string;
    totalCells: number;
    totalArea: number;
    rank: number;
}

@Injectable()
export class LeaderboardService {
    constructor(
        @InjectRepository(Cell)
        private cellRepo: Repository<Cell>,
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
        private cacheService: CacheService,
        private logger: LoggerService,
    ) { }

    async getGlobalLeaderboard(limit: number = 100): Promise<LeaderboardEntry[]> {
        const cacheKey = CacheKeys.LEADERBOARD_GLOBAL;

        // Try to get from cache
        const cached = await this.cacheService.get<LeaderboardEntry[]>(cacheKey);
        if (cached) {
            this.logger.debug('Leaderboard cache HIT', 'LeaderboardService');
            return cached.slice(0, limit);
        }

        this.logger.debug('Leaderboard cache MISS', 'LeaderboardService');

        // Fetch from database
        const results = await this.cellRepo
            .createQueryBuilder('cell')
            .select('cell.owner_id', 'playerId')
            .addSelect('COUNT(cell.h3_index)', 'totalCells')
            .addSelect('SUM(cell.area_m2)', 'totalArea')
            .where('cell.status = :status', { status: CellStatus.ACTIVE })
            .groupBy('cell.owner_id')
            .orderBy('SUM(cell.area_m2)', 'DESC')
            .limit(limit)
            .getRawMany();

        const leaderboard: LeaderboardEntry[] = [];

        for (let i = 0; i < results.length; i++) {
            const result = results[i];
            const player = await this.playerRepo.findOne({
                where: { id: result.playerId },
            });

            if (player) {
                leaderboard.push({
                    playerId: player.id,
                    username: player.username,
                    displayName: player.displayName || player.username,
                    totalCells: parseInt(result.totalCells),
                    totalArea: parseFloat(result.totalArea),
                    rank: i + 1,
                });
            }
        }

        // Cache the result
        await this.cacheService.set(cacheKey, leaderboard, CacheTTL.LEADERBOARD);

        return leaderboard;
    }

    async getCityLeaderboard(city: string, limit: number = 100): Promise<LeaderboardEntry[]> {
        const cacheKey = CacheKeys.LEADERBOARD_CITY(city);

        // Try to get from cache
        const cached = await this.cacheService.get<LeaderboardEntry[]>(cacheKey);
        if (cached) {
            this.logger.debug(`City leaderboard cache HIT for ${city}`, 'LeaderboardService');
            return cached.slice(0, limit);
        }

        this.logger.debug(`City leaderboard cache MISS for ${city}`, 'LeaderboardService');

        // Fetch from database
        const results = await this.cellRepo
            .createQueryBuilder('cell')
            .select('cell.owner_id', 'playerId')
            .addSelect('COUNT(cell.h3_index)', 'totalCells')
            .addSelect('SUM(cell.area_m2)', 'totalArea')
            .where('cell.status = :status', { status: CellStatus.ACTIVE })
            .andWhere('cell.city = :city', { city })
            .groupBy('cell.owner_id')
            .orderBy('SUM(cell.area_m2)', 'DESC')
            .limit(limit)
            .getRawMany();

        const leaderboard: LeaderboardEntry[] = [];

        for (let i = 0; i < results.length; i++) {
            const result = results[i];
            const player = await this.playerRepo.findOne({
                where: { id: result.playerId },
            });

            if (player) {
                leaderboard.push({
                    playerId: player.id,
                    username: player.username,
                    displayName: player.displayName || player.username,
                    totalCells: parseInt(result.totalCells),
                    totalArea: parseFloat(result.totalArea),
                    rank: i + 1,
                });
            }
        }

        // Cache the result
        await this.cacheService.set(cacheKey, leaderboard, CacheTTL.LEADERBOARD);

        return leaderboard;
    }

    async getPlayerRank(playerId: string): Promise<number> {
        const cacheKey = CacheKeys.PLAYER_RANK(playerId);

        // Try to get from cache
        const cached = await this.cacheService.get<number>(cacheKey);
        if (cached !== null) {
            return cached;
        }

        const player = await this.playerRepo.findOne({ where: { id: playerId } });

        if (!player) return -1;

        const count = await this.playerRepo
            .createQueryBuilder('player')
            .where('player.total_area_m2 > :area', { area: player.totalAreaM2 })
            .getCount();

        const rank = count + 1;

        // Cache the rank
        await this.cacheService.set(cacheKey, rank, CacheTTL.PLAYER_STATS);

        return rank;
    }

    /**
     * Invalidate leaderboard caches (call when territory changes)
     */
    async invalidateLeaderboardCache(city?: string): Promise<void> {
        await this.cacheService.delete(CacheKeys.LEADERBOARD_GLOBAL);

        if (city) {
            await this.cacheService.delete(CacheKeys.LEADERBOARD_CITY(city));
        }

        // Invalidate all player ranks
        await this.cacheService.deletePattern('player:rank:*');

        this.logger.log('Leaderboard cache invalidated', 'LeaderboardService');
    }
}
