import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../entities/player.entity';
import { Cell } from '../entities/cell.entity';

interface DailyReward {
    day: number;
    xp: number;
    bonus?: string;
    icon: string;
}

const DAILY_REWARDS: DailyReward[] = [
    { day: 1, xp: 100, icon: '🎁' },
    { day: 2, xp: 150, icon: '🎁' },
    { day: 3, xp: 200, icon: '🎁' },
    { day: 4, xp: 250, icon: '🎁' },
    { day: 5, xp: 300, icon: '🎁' },
    { day: 6, xp: 400, icon: '🎁' },
    { day: 7, xp: 500, bonus: 'Territory Shield (24h)', icon: '🎁✨' },
];

@Injectable()
export class RewardService {
    constructor(
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
        @InjectRepository(Cell)
        private cellRepo: Repository<Cell>,
    ) { }

    /**
     * Calculate daily defense rewards
     */
    async calculateDefenseReward(playerId: string): Promise<number> {
        const cells = await this.cellRepo.find({
            where: { ownerId: playerId, status: 'active' },
        });

        // Base reward: 10 XP per defended cell
        const baseReward = cells.length * 10;

        // Streak multiplier
        const player = await this.playerRepo.findOne({ where: { id: playerId } });
        const streakMultiplier = Math.min(player?.trustScore || 1, 3); // Max 3x

        return Math.round(baseReward * streakMultiplier);
    }

    /**
     * Calculate contested zone bonus
     */
    async calculateContestedBonus(cellId: string): Promise<number> {
        // High-traffic areas get bonus XP
        // This would check cell change frequency in production
        const changeFrequency = Math.random(); // Placeholder

        if (changeFrequency > 0.8) {
            return 50; // High-traffic: +50 XP
        } else if (changeFrequency > 0.5) {
            return 25; // Medium-traffic: +25 XP
        }

        return 0;
    }

    /**
     * Calculate exploration bonus
     */
    async calculateExplorationBonus(playerId: string, cellId: string): Promise<number> {
        // Bonus for claiming cells in new areas
        // Check if player has claimed cells nearby
        const nearbyOwnedCells = await this.cellRepo
            .createQueryBuilder('cell')
            .where('cell.owner_id = :playerId', { playerId })
            .andWhere('cell.h3_index != :cellId', { cellId })
            .getCount();

        if (nearbyOwnedCells === 0) {
            return 100; // First cell in new area: +100 XP
        }

        return 0;
    }

    /**
     * Get daily login reward
     */
    getDailyLoginReward(loginStreak: number): DailyReward {
        const day = ((loginStreak - 1) % 7) + 1;
        return DAILY_REWARDS[day - 1];
    }

    /**
     * Calculate total rewards for a session
     */
    async calculateSessionRewards(
        playerId: string,
        cellsClaimed: number,
        cellsCaptured: number,
        cellsDefended: number,
    ): Promise<{
        total: number;
        breakdown: {
            claimed: number;
            captured: number;
            defended: number;
            bonus: number;
        };
    }> {
        const claimedReward = cellsClaimed * 20; // 20 XP per new cell
        const capturedReward = cellsCaptured * 50; // 50 XP per captured cell
        const defendedReward = cellsDefended * 10; // 10 XP per defended cell

        const defenseBonus = await this.calculateDefenseReward(playerId);

        return {
            total: claimedReward + capturedReward + defendedReward + defenseBonus,
            breakdown: {
                claimed: claimedReward,
                captured: capturedReward,
                defended: defendedReward,
                bonus: defenseBonus,
            },
        };
    }

    /**
     * Get rank-based rewards
     */
    getRankReward(rank: number): number {
        if (rank === 1) return 1000; // 1st place
        if (rank === 2) return 500; // 2nd place
        if (rank === 3) return 250; // 3rd place
        if (rank <= 10) return 100; // Top 10
        if (rank <= 50) return 50; // Top 50
        return 0;
    }
}
