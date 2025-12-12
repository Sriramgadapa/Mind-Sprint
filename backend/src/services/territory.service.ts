import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cell, CellStatus } from '../entities/cell.entity';
import { TerritoryHistory, ChangeType } from '../entities/territory-history.entity';
import * as h3 from 'h3-js';

@Injectable()
export class TerritoryService {
    constructor(
        @InjectRepository(Cell)
        private cellRepo: Repository<Cell>,
        @InjectRepository(TerritoryHistory)
        private historyRepo: Repository<TerritoryHistory>,
    ) { }

    /**
     * Claim or update territory cells for a player
     */
    async claimCells(
        playerId: string,
        h3Cells: string[],
        location: { city?: string; state?: string; country?: string },
    ): Promise<{ claimed: number; captured: number; defended: number }> {
        let claimed = 0;
        let captured = 0;
        let defended = 0;

        const takeoverThreshold = parseInt(process.env.TAKEOVER_THRESHOLD_PERCENT) || 30;

        for (const h3Index of h3Cells) {
            const existingCell = await this.cellRepo.findOne({ where: { h3Index } });

            if (!existingCell) {
                // New territory - claim it
                await this.createCell(h3Index, playerId, location);
                claimed++;
            } else if (existingCell.ownerId === playerId) {
                // Player's own territory - update defense timestamp
                existingCell.lastWalk = new Date();
                existingCell.status = CellStatus.ACTIVE;
                await this.cellRepo.save(existingCell);
                defended++;
            } else {
                // Enemy territory - attempt takeover
                // For now, simple takeover on any intersection
                // TODO: Implement overlap percentage calculation
                const canTakeover = true; // Simplified for MVP

                if (canTakeover) {
                    await this.transferOwnership(existingCell, playerId, ChangeType.CAPTURED);
                    captured++;
                }
            }
        }

        return { claimed, captured, defended };
    }

    /**
     * Create a new cell
     */
    private async createCell(
        h3Index: string,
        ownerId: string,
        location: { city?: string; state?: string; country?: string },
    ): Promise<Cell> {
        const areaM2 = h3.cellArea(h3Index, 'm2');

        const cell = this.cellRepo.create({
            h3Index,
            ownerId,
            ownerSince: new Date(),
            lastWalk: new Date(),
            status: CellStatus.ACTIVE,
            areaM2,
            city: location.city,
            state: location.state,
            country: location.country,
        });

        return await this.cellRepo.save(cell);
    }

    /**
     * Transfer cell ownership from one player to another
     */
    private async transferOwnership(
        cell: Cell,
        newOwnerId: string,
        changeType: ChangeType,
    ): Promise<void> {
        const previousOwnerId = cell.ownerId;

        // Update cell
        cell.ownerId = newOwnerId;
        cell.ownerSince = new Date();
        cell.lastWalk = new Date();
        cell.status = CellStatus.ACTIVE;
        await this.cellRepo.save(cell);

        // Record history
        const history = this.historyRepo.create({
            h3Index: cell.h3Index,
            previousOwnerId,
            newOwnerId,
            changeType,
            overlapPercent: 100, // Simplified for MVP
        });
        await this.historyRepo.save(history);
    }

    /**
     * Get all cells owned by a player
     */
    async getPlayerCells(playerId: string): Promise<Cell[]> {
        return await this.cellRepo.find({
            where: { ownerId: playerId, status: CellStatus.ACTIVE },
        });
    }

    /**
     * Get cells in a bounding box for map display
     */
    async getCellsInBounds(
        minLat: number,
        minLon: number,
        maxLat: number,
        maxLon: number,
    ): Promise<Cell[]> {
        // TODO: Implement spatial query with PostGIS
        // For now, return all active cells (not scalable)
        return await this.cellRepo.find({
            where: { status: CellStatus.ACTIVE },
            take: 1000, // Limit for performance
        });
    }

    /**
     * Check and mark vulnerable/lost territories (run by cron)
     */
    async checkDefenseStatus(): Promise<void> {
        const now = new Date();
        const defensePeriodHours = parseInt(process.env.DEFENSE_PERIOD_HOURS) || 24;
        const vulnerablePeriodHours = parseInt(process.env.VULNERABLE_PERIOD_HOURS) || 48;

        // Mark as vulnerable (24-48 hours)
        const vulnerableThreshold = new Date(now.getTime() - defensePeriodHours * 60 * 60 * 1000);
        await this.cellRepo
            .createQueryBuilder()
            .update(Cell)
            .set({ status: CellStatus.VULNERABLE })
            .where('last_walk < :threshold', { threshold: vulnerableThreshold })
            .andWhere('status = :status', { status: CellStatus.ACTIVE })
            .execute();

        // Mark as lost (48+ hours)
        const lostThreshold = new Date(now.getTime() - vulnerablePeriodHours * 60 * 60 * 1000);
        const lostCells = await this.cellRepo.find({
            where: { status: CellStatus.VULNERABLE },
            select: ['h3Index', 'ownerId'],
        });

        for (const cell of lostCells) {
            const cellData = await this.cellRepo.findOne({ where: { h3Index: cell.h3Index } });
            if (cellData && new Date(cellData.lastWalk) < lostThreshold) {
                // Record loss in history
                await this.historyRepo.save({
                    h3Index: cell.h3Index,
                    previousOwnerId: cell.ownerId,
                    newOwnerId: null,
                    changeType: ChangeType.LOST,
                });

                // Remove ownership
                cellData.ownerId = null;
                cellData.status = CellStatus.LOST;
                await this.cellRepo.save(cellData);
            }
        }
    }
}
