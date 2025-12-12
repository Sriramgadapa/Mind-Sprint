import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cell } from '../entities/cell.entity';
import { Player } from '../entities/player.entity';
import { Cron, CronExpression } from '@nestjs/schedule';

export enum TerritoryLevel {
    SURFACE = 1,
    STRONGHOLD = 2,
    FORTRESS = 3,
}

interface TerritoryUpgrade {
    level: TerritoryLevel;
    strengthPoints: number;
    captureThreshold: number;
    decayRate: number;
    xpMultiplier: number;
}

const TERRITORY_UPGRADES: Record<TerritoryLevel, TerritoryUpgrade> = {
    [TerritoryLevel.SURFACE]: {
        level: 1,
        strengthPoints: 100,
        captureThreshold: 30,
        decayRate: 1.0,
        xpMultiplier: 1.0,
    },
    [TerritoryLevel.STRONGHOLD]: {
        level: 2,
        strengthPoints: 500,
        captureThreshold: 50,
        decayRate: 0.7,
        xpMultiplier: 1.5,
    },
    [TerritoryLevel.FORTRESS]: {
        level: 3,
        strengthPoints: 2000,
        captureThreshold: 70,
        decayRate: 0.5,
        xpMultiplier: 2.0,
    },
};

@Injectable()
export class TerritoryLevelService {
    constructor(
        @InjectRepository(Cell)
        private cellRepo: Repository<Cell>,
    ) { }

    /**
     * Add strength points to a territory
     */
    async addStrengthPoints(h3Index: string, points: number = 10): Promise<Cell> {
        const cell = await this.cellRepo.findOne({ where: { h3Index } });

        if (!cell) {
            throw new Error('Cell not found');
        }

        cell.strengthPoints = (cell.strengthPoints || 0) + points;
        cell.lastVisited = new Date();

        // Check for level up
        const newLevel = this.calculateLevel(cell.strengthPoints);
        if (newLevel > cell.level) {
            cell.level = newLevel;
            // Trigger level up notification
            await this.notifyLevelUp(cell);
        }

        return await this.cellRepo.save(cell);
    }

    /**
     * Calculate territory level based on strength points
     */
    calculateLevel(strengthPoints: number): TerritoryLevel {
        if (strengthPoints >= TERRITORY_UPGRADES[TerritoryLevel.FORTRESS].strengthPoints) {
            return TerritoryLevel.FORTRESS;
        }
        if (strengthPoints >= TERRITORY_UPGRADES[TerritoryLevel.STRONGHOLD].strengthPoints) {
            return TerritoryLevel.STRONGHOLD;
        }
        return TerritoryLevel.SURFACE;
    }

    /**
     * Get capture threshold for a territory level
     */
    getCaptureThreshold(level: TerritoryLevel): number {
        return TERRITORY_UPGRADES[level].captureThreshold;
    }

    /**
     * Get XP multiplier for a territory level
     */
    getXPMultiplier(level: TerritoryLevel): number {
        return TERRITORY_UPGRADES[level].xpMultiplier;
    }

    /**
     * Check if a territory can be captured
     */
    async canCapture(
        h3Index: string,
        overlapPercentage: number,
    ): Promise<{ canCapture: boolean; threshold: number }> {
        const cell = await this.cellRepo.findOne({ where: { h3Index } });

        if (!cell || !cell.ownerId) {
            return { canCapture: true, threshold: 30 };
        }

        const threshold = this.getCaptureThreshold(cell.level);
        return {
            canCapture: overlapPercentage >= threshold,
            threshold,
        };
    }

    /**
     * Calculate decay for a territory
     */
    calculateDecay(lastVisited: Date): number {
        const now = new Date();
        const daysSince = Math.floor(
            (now.getTime() - lastVisited.getTime()) / (1000 * 60 * 60 * 24)
        );

        // Grace period: no decay for first 3 days
        if (daysSince <= 3) return 0;

        // Days 4-7: -10% per day
        if (daysSince <= 7) {
            return (daysSince - 3) * 10;
        }

        // Days 8+: -20% per day
        return 40 + (daysSince - 7) * 20;
    }

    /**
     * Process daily decay (cron job)
     */
    @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
    async processDecay(): Promise<void> {
        console.log('Processing territory decay...');

        const cells = await this.cellRepo.find({
            where: { ownerId: Not(IsNull()) },
        });

        let decayedCount = 0;
        let lostCount = 0;

        for (const cell of cells) {
            const decayPercentage = this.calculateDecay(cell.lastVisited);

            if (decayPercentage > 0) {
                const decayAmount = Math.floor((cell.strengthPoints * decayPercentage) / 100);
                cell.strengthPoints = Math.max(0, cell.strengthPoints - decayAmount);

                // Check if territory is lost
                if (cell.strengthPoints === 0) {
                    const previousOwner = cell.ownerId;
                    cell.ownerId = null;
                    cell.level = TerritoryLevel.SURFACE;
                    lostCount++;

                    // Notify player of territory loss
                    await this.notifyTerritoryLost(previousOwner, cell.h3Index);
                } else {
                    // Check for level downgrade
                    const newLevel = this.calculateLevel(cell.strengthPoints);
                    if (newLevel < cell.level) {
                        cell.level = newLevel;
                    }
                    decayedCount++;
                }

                await this.cellRepo.save(cell);
            }
        }

        console.log(`Decay processed: ${decayedCount} decayed, ${lostCount} lost`);
    }

    /**
     * Get vulnerable territories for a player
     */
    async getVulnerableTerritories(playerId: string): Promise<Cell[]> {
        const cells = await this.cellRepo.find({
            where: { ownerId: playerId },
        });

        return cells.filter(cell => {
            const decayPercentage = this.calculateDecay(cell.lastVisited);
            return decayPercentage >= 30; // 30%+ decay = vulnerable
        });
    }

    /**
     * Get territory stats for a player
     */
    async getTerritoryStats(playerId: string): Promise<{
        total: number;
        surface: number;
        stronghold: number;
        fortress: number;
        vulnerable: number;
        averageStrength: number;
    }> {
        const cells = await this.cellRepo.find({
            where: { ownerId: playerId },
        });

        const vulnerable = cells.filter(cell => {
            const decay = this.calculateDecay(cell.lastVisited);
            return decay >= 30;
        });

        const totalStrength = cells.reduce((sum, cell) => sum + (cell.strengthPoints || 0), 0);

        return {
            total: cells.length,
            surface: cells.filter(c => c.level === TerritoryLevel.SURFACE).length,
            stronghold: cells.filter(c => c.level === TerritoryLevel.STRONGHOLD).length,
            fortress: cells.filter(c => c.level === TerritoryLevel.FORTRESS).length,
            vulnerable: vulnerable.length,
            averageStrength: cells.length > 0 ? Math.floor(totalStrength / cells.length) : 0,
        };
    }

    /**
     * Notify player of level up
     */
    private async notifyLevelUp(cell: Cell): Promise<void> {
        // Implementation would send notification via WebSocket/Push
        console.log(`Territory ${cell.h3Index} upgraded to level ${cell.level}`);
    }

    /**
     * Notify player of territory loss
     */
    private async notifyTerritoryLost(playerId: string, h3Index: string): Promise<void> {
        // Implementation would send notification via WebSocket/Push
        console.log(`Player ${playerId} lost territory ${h3Index} due to decay`);
    }
}
