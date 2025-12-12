import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../entities/player.entity';
import { SkillTreeService } from './skill-tree.service';

interface LevelPerk {
    level: number;
    name: string;
    effect: string;
    description: string;
}

const LEVEL_PERKS: LevelPerk[] = [
    { level: 5, name: 'Extended Range', effect: 'claim_radius_+1m', description: 'Claim radius increased by 1 meter' },
    { level: 10, name: 'Quick Defender', effect: 'defense_cooldown_-10%', description: 'Defense cooldown reduced by 10%' },
    { level: 15, name: 'XP Boost I', effect: 'xp_multiplier_1.1x', description: 'All XP gains increased by 10%' },
    { level: 20, name: 'XP Boost II', effect: 'xp_multiplier_1.2x', description: 'All XP gains increased by 20%' },
    { level: 25, name: 'Territory Expansion', effect: 'max_cells_+50', description: 'Can own 50 more cells' },
    { level: 30, name: 'Decay Resistance I', effect: 'decay_rate_-15%', description: 'Territory decay reduced by 15%' },
    { level: 40, name: 'Conquest Master', effect: 'capture_bonus_+25%', description: 'Capture rewards increased by 25%' },
    { level: 50, name: 'Territory Shield', effect: 'decay_immunity_24h', description: '24h decay immunity after each walk' },
    { level: 60, name: 'XP Boost III', effect: 'xp_multiplier_1.5x', description: 'All XP gains increased by 50%' },
    { level: 75, name: 'Decay Resistance II', effect: 'decay_rate_-30%', description: 'Territory decay reduced by 30%' },
    { level: 90, name: 'Master Walker', effect: 'all_bonuses_+50%', description: 'All bonuses increased by 50%' },
    { level: 100, name: 'Legendary Status', effect: 'all_bonuses_2x', description: 'All bonuses doubled' },
];

@Injectable()
export class PlayerLevelService {
    constructor(
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
        private skillTreeService: SkillTreeService,
    ) { }

    /**
     * Calculate level from XP (exponential curve)
     */
    calculateLevel(xp: number): number {
        // Formula: level = sqrt(xp / 100) + 1
        return Math.floor(Math.sqrt(xp / 100)) + 1;
    }

    /**
     * Calculate XP required for next level
     */
    calculateXPForLevel(level: number): number {
        // Inverse formula: xp = (level - 1)^2 * 100
        return Math.pow(level - 1, 2) * 100;
    }

    /**
     * Add XP to player and handle level ups
     */
    async addXP(
        playerId: string,
        xp: number,
    ): Promise<{
        newXP: number;
        newLevel: number;
        leveledUp: boolean;
        levelsGained: number;
        perksUnlocked: LevelPerk[];
        skillPointsEarned: number;
    }> {
        const player = await this.playerRepo.findOne({ where: { id: playerId } });

        if (!player) {
            throw new Error('Player not found');
        }

        const oldLevel = this.calculateLevel(player.totalXP || 0);
        const newXP = (player.totalXP || 0) + xp;
        const newLevel = this.calculateLevel(newXP);

        const leveledUp = newLevel > oldLevel;
        const levelsGained = newLevel - oldLevel;

        // Update player
        player.totalXP = newXP;

        // Check for perk unlocks
        const perksUnlocked = LEVEL_PERKS.filter(
            perk => perk.level > oldLevel && perk.level <= newLevel
        );

        // Award skill points (1 per 5 levels)
        let skillPointsEarned = 0;
        if (leveledUp) {
            skillPointsEarned = await this.skillTreeService.awardSkillPoints(
                playerId,
                levelsGained
            );
        }

        await this.playerRepo.save(player);

        // Send level up notification if leveled up
        if (leveledUp) {
            await this.notifyLevelUp(player, newLevel, perksUnlocked);
        }

        return {
            newXP,
            newLevel,
            leveledUp,
            levelsGained,
            perksUnlocked,
            skillPointsEarned,
        };
    }

    /**
     * Get player level info
     */
    async getPlayerLevelInfo(playerId: string): Promise<{
        level: number;
        currentXP: number;
        xpForNextLevel: number;
        xpProgress: number;
        unlockedPerks: LevelPerk[];
        nextPerk: LevelPerk | null;
    }> {
        const player = await this.playerRepo.findOne({ where: { id: playerId } });

        if (!player) {
            throw new Error('Player not found');
        }

        const level = this.calculateLevel(player.totalXP || 0);
        const xpForCurrentLevel = this.calculateXPForLevel(level);
        const xpForNextLevel = this.calculateXPForLevel(level + 1);
        const xpProgress = ((player.totalXP || 0) - xpForCurrentLevel) / (xpForNextLevel - xpForCurrentLevel) * 100;

        const unlockedPerks = LEVEL_PERKS.filter(perk => perk.level <= level);
        const nextPerk = LEVEL_PERKS.find(perk => perk.level > level) || null;

        return {
            level,
            currentXP: player.totalXP || 0,
            xpForNextLevel: xpForNextLevel - (player.totalXP || 0),
            xpProgress,
            unlockedPerks,
            nextPerk,
        };
    }

    /**
     * Get all perks for a player
     */
    async getPlayerPerks(playerId: string): Promise<{
        active: LevelPerk[];
        upcoming: LevelPerk[];
    }> {
        const player = await this.playerRepo.findOne({ where: { id: playerId } });

        if (!player) {
            throw new Error('Player not found');
        }

        const level = this.calculateLevel(player.totalXP || 0);

        return {
            active: LEVEL_PERKS.filter(perk => perk.level <= level),
            upcoming: LEVEL_PERKS.filter(perk => perk.level > level),
        };
    }

    /**
     * Apply level perks to player bonuses
     */
    applyLevelPerks(player: Player): {
        xpMultiplier: number;
        claimRadius: number;
        decayRate: number;
        captureBonus: number;
    } {
        const level = this.calculateLevel(player.totalXP || 0);
        const activePerks = LEVEL_PERKS.filter(perk => perk.level <= level);

        let bonuses = {
            xpMultiplier: 1.0,
            claimRadius: 0,
            decayRate: 1.0,
            captureBonus: 1.0,
        };

        activePerks.forEach(perk => {
            if (perk.effect.includes('xp_multiplier')) {
                const multiplier = parseFloat(perk.effect.split('_').pop().replace('x', ''));
                bonuses.xpMultiplier = Math.max(bonuses.xpMultiplier, multiplier);
            }

            if (perk.effect.includes('claim_radius')) {
                const radius = parseInt(perk.effect.match(/\d+/)?.[0] || '0');
                bonuses.claimRadius += radius;
            }

            if (perk.effect.includes('decay_rate')) {
                const reduction = parseInt(perk.effect.match(/\d+/)?.[0] || '0');
                bonuses.decayRate *= (1 - reduction / 100);
            }

            if (perk.effect.includes('capture_bonus')) {
                const bonus = parseInt(perk.effect.match(/\d+/)?.[0] || '0');
                bonuses.captureBonus *= (1 + bonus / 100);
            }

            // Special perks
            if (perk.effect === 'all_bonuses_+50%') {
                bonuses.xpMultiplier *= 1.5;
                bonuses.captureBonus *= 1.5;
            }

            if (perk.effect === 'all_bonuses_2x') {
                bonuses.xpMultiplier *= 2;
                bonuses.captureBonus *= 2;
            }
        });

        return bonuses;
    }

    /**
     * Get leaderboard by level
     */
    async getLevelLeaderboard(limit: number = 50): Promise<{
        rank: number;
        playerId: string;
        username: string;
        level: number;
        totalXP: number;
    }[]> {
        const players = await this.playerRepo.find({
            order: { totalXP: 'DESC' },
            take: limit,
        });

        return players.map((player, index) => ({
            rank: index + 1,
            playerId: player.id,
            username: player.username,
            level: this.calculateLevel(player.totalXP || 0),
            totalXP: player.totalXP || 0,
        }));
    }

    /**
     * Notify player of level up
     */
    private async notifyLevelUp(
        player: Player,
        newLevel: number,
        perksUnlocked: LevelPerk[],
    ): Promise<void> {
        // Implementation would send notification via WebSocket/Push
        console.log(`Player ${player.username} reached level ${newLevel}!`);

        if (perksUnlocked.length > 0) {
            console.log(`Unlocked perks: ${perksUnlocked.map(p => p.name).join(', ')}`);
        }
    }
}
