import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../entities/player.entity';

export enum SkillTree {
    EXPLORER = 'explorer',
    DEFENDER = 'defender',
    CONQUEROR = 'conqueror',
}

interface SkillTier {
    tier: number;
    name: string;
    description: string;
    effect: string;
    cost: number;
}

const SKILL_TREES: Record<SkillTree, SkillTier[]> = {
    [SkillTree.EXPLORER]: [
        {
            tier: 1,
            name: 'Extended Range',
            description: 'Increase claim radius by 5 meters',
            effect: 'claim_radius_+5',
            cost: 1,
        },
        {
            tier: 2,
            name: 'Far Sight',
            description: 'Reveal fog of war 2× distance',
            effect: 'fog_distance_2x',
            cost: 2,
        },
        {
            tier: 3,
            name: 'Discovery Master',
            description: 'Discovery bonus +50%',
            effect: 'discovery_bonus_1.5x',
            cost: 3,
        },
        {
            tier: 4,
            name: 'Auto Claim',
            description: 'Automatically claim nearby unclaimed cells',
            effect: 'auto_claim_enabled',
            cost: 5,
        },
    ],
    [SkillTree.DEFENDER]: [
        {
            tier: 1,
            name: 'Reinforced Walls',
            description: 'Decay rate reduced by 25%',
            effect: 'decay_rate_-25%',
            cost: 1,
        },
        {
            tier: 2,
            name: 'Defense Mastery',
            description: 'Defense streak bonus +50%',
            effect: 'defense_bonus_1.5x',
            cost: 2,
        },
        {
            tier: 3,
            name: 'Territory Shield',
            description: 'Immunity to decay for 1 week',
            effect: 'decay_immunity_7d',
            cost: 3,
        },
        {
            tier: 4,
            name: 'Counter Attack',
            description: 'Automatically reclaim lost territories',
            effect: 'auto_reclaim_enabled',
            cost: 5,
        },
    ],
    [SkillTree.CONQUEROR]: [
        {
            tier: 1,
            name: 'Aggressive Expansion',
            description: 'Capture threshold reduced by 10%',
            effect: 'capture_threshold_-10%',
            cost: 1,
        },
        {
            tier: 2,
            name: 'Conquest Rewards',
            description: 'Conquest XP increased by 100%',
            effect: 'conquest_xp_2x',
            cost: 2,
        },
        {
            tier: 3,
            name: 'Multi Capture',
            description: 'Claim 3× cells per walk',
            effect: 'cell_multiplier_3x',
            cost: 3,
        },
        {
            tier: 4,
            name: 'Territory Raid',
            description: 'Can capture fortress-level territories',
            effect: 'fortress_capture_enabled',
            cost: 5,
        },
    ],
};

interface PlayerSkills {
    explorer: number;
    defender: number;
    conqueror: number;
    skillPoints: number;
}

@Injectable()
export class SkillTreeService {
    constructor(
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
    ) { }

    /**
     * Get player's current skills
     */
    async getPlayerSkills(playerId: string): Promise<PlayerSkills> {
        const player = await this.playerRepo.findOne({ where: { id: playerId } });

        if (!player) {
            throw new Error('Player not found');
        }

        return {
            explorer: player.explorerTier || 0,
            defender: player.defenderTier || 0,
            conqueror: player.conquerorTier || 0,
            skillPoints: player.skillPoints || 0,
        };
    }

    /**
     * Unlock skill tier
     */
    async unlockSkill(
        playerId: string,
        tree: SkillTree,
        tier: number,
    ): Promise<{ success: boolean; message: string }> {
        const player = await this.playerRepo.findOne({ where: { id: playerId } });

        if (!player) {
            return { success: false, message: 'Player not found' };
        }

        const currentTier = this.getCurrentTier(player, tree);
        const skillPoints = player.skillPoints || 0;

        // Validate unlock
        if (tier !== currentTier + 1) {
            return { success: false, message: 'Must unlock tiers in order' };
        }

        const skill = SKILL_TREES[tree][tier - 1];
        if (!skill) {
            return { success: false, message: 'Invalid tier' };
        }

        if (skillPoints < skill.cost) {
            return { success: false, message: 'Not enough skill points' };
        }

        // Unlock skill
        player.skillPoints -= skill.cost;
        this.setTier(player, tree, tier);

        await this.playerRepo.save(player);

        return {
            success: true,
            message: `Unlocked ${skill.name}!`,
        };
    }

    /**
     * Reset skill tree
     */
    async resetSkills(
        playerId: string,
        tree: SkillTree,
    ): Promise<{ success: boolean; refundedPoints: number }> {
        const player = await this.playerRepo.findOne({ where: { id: playerId } });

        if (!player) {
            return { success: false, refundedPoints: 0 };
        }

        const currentTier = this.getCurrentTier(player, tree);
        let refundedPoints = 0;

        // Calculate refund
        for (let i = 0; i < currentTier; i++) {
            refundedPoints += SKILL_TREES[tree][i].cost;
        }

        // Reset tree
        this.setTier(player, tree, 0);
        player.skillPoints = (player.skillPoints || 0) + refundedPoints;

        await this.playerRepo.save(player);

        return { success: true, refundedPoints };
    }

    /**
     * Apply skill bonuses to player stats
     */
    applySkillBonuses(player: Player): {
        claimRadius: number;
        decayRate: number;
        captureThreshold: number;
        xpMultiplier: number;
        fogDistance: number;
        cellMultiplier: number;
    } {
        const bonuses = {
            claimRadius: 5,
            decayRate: 1.0,
            captureThreshold: 30,
            xpMultiplier: 1.0,
            fogDistance: 1.0,
            cellMultiplier: 1.0,
        };

        // Explorer bonuses
        const explorerTier = player.explorerTier || 0;
        if (explorerTier >= 1) bonuses.claimRadius += 5;
        if (explorerTier >= 2) bonuses.fogDistance = 2.0;

        // Defender bonuses
        const defenderTier = player.defenderTier || 0;
        if (defenderTier >= 1) bonuses.decayRate *= 0.75;
        if (defenderTier >= 2) bonuses.xpMultiplier *= 1.5;

        // Conqueror bonuses
        const conquerorTier = player.conquerorTier || 0;
        if (conquerorTier >= 1) bonuses.captureThreshold -= 10;
        if (conquerorTier >= 2) bonuses.xpMultiplier *= 2.0;
        if (conquerorTier >= 3) bonuses.cellMultiplier = 3.0;

        return bonuses;
    }

    /**
     * Award skill points (1 point per 5 levels)
     */
    async awardSkillPoints(playerId: string, levels: number): Promise<number> {
        const player = await this.playerRepo.findOne({ where: { id: playerId } });

        if (!player) {
            return 0;
        }

        const skillPointsEarned = Math.floor(levels / 5);
        player.skillPoints = (player.skillPoints || 0) + skillPointsEarned;

        await this.playerRepo.save(player);

        return skillPointsEarned;
    }

    /**
     * Get all skill trees with unlock status
     */
    async getSkillTreesWithStatus(playerId: string): Promise<any> {
        const player = await this.playerRepo.findOne({ where: { id: playerId } });

        if (!player) {
            throw new Error('Player not found');
        }

        const result = {};

        Object.entries(SKILL_TREES).forEach(([tree, tiers]) => {
            const currentTier = this.getCurrentTier(player, tree as SkillTree);

            result[tree] = tiers.map((skill, index) => ({
                ...skill,
                unlocked: index < currentTier,
                canUnlock: index === currentTier && (player.skillPoints || 0) >= skill.cost,
            }));
        });

        return result;
    }

    /**
     * Helper: Get current tier for a skill tree
     */
    private getCurrentTier(player: Player, tree: SkillTree): number {
        switch (tree) {
            case SkillTree.EXPLORER:
                return player.explorerTier || 0;
            case SkillTree.DEFENDER:
                return player.defenderTier || 0;
            case SkillTree.CONQUEROR:
                return player.conquerorTier || 0;
            default:
                return 0;
        }
    }

    /**
     * Helper: Set tier for a skill tree
     */
    private setTier(player: Player, tree: SkillTree, tier: number): void {
        switch (tree) {
            case SkillTree.EXPLORER:
                player.explorerTier = tier;
                break;
            case SkillTree.DEFENDER:
                player.defenderTier = tier;
                break;
            case SkillTree.CONQUEROR:
                player.conquerorTier = tier;
                break;
        }
    }
}
