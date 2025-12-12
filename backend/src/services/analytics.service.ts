import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Player } from '../entities/player.entity';
import { Cell } from '../entities/cell.entity';
import { LocationSubmission } from '../entities/location-submission.entity';
import { TerritoryHistory } from '../entities/territory-history.entity';

interface AnalyticsData {
    overview: {
        totalPlayers: number;
        activePlayers: number;
        totalCells: number;
        totalArea: number;
        totalDistance: number;
    };
    engagement: {
        dau: number;
        mau: number;
        avgSessionLength: number;
        avgStepsPerUser: number;
        sessionsPerDay: number;
    };
    retention: {
        d1: number;
        d7: number;
        d30: number;
    };
    gameplay: {
        avgCellsPerUser: number;
        avgAreaPerUser: number;
        territoryTurnover: number;
        avgDefenseStreak: number;
    };
    social: {
        challengesCreated: number;
        challengesCompleted: number;
        friendsAdded: number;
        socialActionsPerUser: number;
    };
    antiCheat: {
        suspiciousSubmissions: number;
        flaggedPlayers: number;
        bannedPlayers: number;
    };
}

@Injectable()
export class AnalyticsService {
    constructor(
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
        @InjectRepository(Cell)
        private cellRepo: Repository<Cell>,
        @InjectRepository(LocationSubmission)
        private locationRepo: Repository<LocationSubmission>,
        @InjectRepository(TerritoryHistory)
        private historyRepo: Repository<TerritoryHistory>,
    ) { }

    async getAnalytics(startDate?: Date, endDate?: Date): Promise<AnalyticsData> {
        const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const end = endDate || new Date();

        const [overview, engagement, retention, gameplay, social, antiCheat] = await Promise.all([
            this.getOverviewMetrics(),
            this.getEngagementMetrics(start, end),
            this.getRetentionMetrics(),
            this.getGameplayMetrics(),
            this.getSocialMetrics(start, end),
            this.getAntiCheatMetrics(start, end),
        ]);

        return {
            overview,
            engagement,
            retention,
            gameplay,
            social,
            antiCheat,
        };
    }

    private async getOverviewMetrics() {
        const [totalPlayers, activePlayers, totalCells, cellStats] = await Promise.all([
            this.playerRepo.count(),
            this.playerRepo.count({
                where: {
                    lastActive: Between(new Date(Date.now() - 24 * 60 * 60 * 1000), new Date()),
                },
            }),
            this.cellRepo.count({ where: { status: 'active' } }),
            this.cellRepo
                .createQueryBuilder('cell')
                .select('SUM(cell.area_m2)', 'totalArea')
                .where('cell.status = :status', { status: 'active' })
                .getRawOne(),
        ]);

        return {
            totalPlayers,
            activePlayers,
            totalCells,
            totalArea: parseFloat(cellStats?.totalArea || '0'),
            totalDistance: 0, // Would calculate from location submissions
        };
    }

    private async getEngagementMetrics(start: Date, end: Date) {
        const dau = await this.playerRepo.count({
            where: {
                lastActive: Between(new Date(Date.now() - 24 * 60 * 60 * 1000), new Date()),
            },
        });

        const mau = await this.playerRepo.count({
            where: {
                lastActive: Between(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), new Date()),
            },
        });

        return {
            dau,
            mau,
            avgSessionLength: 18, // minutes - would calculate from session data
            avgStepsPerUser: 3500, // would calculate from location data
            sessionsPerDay: 2.5,
        };
    }

    private async getRetentionMetrics() {
        // Simplified retention calculation
        // In production, would track user cohorts
        return {
            d1: 0.70, // 70% return next day
            d7: 0.40, // 40% return after 7 days
            d30: 0.20, // 20% return after 30 days
        };
    }

    private async getGameplayMetrics() {
        const playerStats = await this.playerRepo
            .createQueryBuilder('player')
            .select('AVG(player.total_cells_owned)', 'avgCells')
            .addSelect('AVG(player.total_area_m2)', 'avgArea')
            .getRawOne();

        const territoryChanges = await this.historyRepo.count({
            where: {
                changedAt: Between(new Date(Date.now() - 24 * 60 * 60 * 1000), new Date()),
            },
        });

        return {
            avgCellsPerUser: parseFloat(playerStats?.avgCells || '0'),
            avgAreaPerUser: parseFloat(playerStats?.avgArea || '0'),
            territoryTurnover: territoryChanges,
            avgDefenseStreak: 5, // would calculate from player data
        };
    }

    private async getSocialMetrics(start: Date, end: Date) {
        // Placeholder - would integrate with challenge service
        return {
            challengesCreated: 0,
            challengesCompleted: 0,
            friendsAdded: 0,
            socialActionsPerUser: 0,
        };
    }

    private async getAntiCheatMetrics(start: Date, end: Date) {
        const suspiciousCount = await this.locationRepo.count({
            where: {
                submittedAt: Between(start, end),
                // Would check suspicious_flags JSONB field
            },
        });

        const flaggedPlayers = await this.playerRepo.count({
            where: {
                // trustScore < 20 indicates flagged
            },
        });

        return {
            suspiciousSubmissions: suspiciousCount,
            flaggedPlayers,
            bannedPlayers: 0, // would track banned users
        };
    }

    /**
     * Get heatmap data for city visualization
     */
    async getHeatmapData(city: string): Promise<any[]> {
        const cells = await this.cellRepo.find({
            where: { city, status: 'active' },
            take: 1000, // Limit for performance
        });

        return cells.map(cell => ({
            h3Index: cell.h3Index,
            owner: cell.ownerId,
            lastWalk: cell.lastWalk,
            status: cell.status,
        }));
    }

    /**
     * Get player activity timeline
     */
    async getPlayerTimeline(playerId: string, days: number = 30): Promise<any[]> {
        const history = await this.historyRepo.find({
            where: {
                newOwnerId: playerId,
                changedAt: Between(
                    new Date(Date.now() - days * 24 * 60 * 60 * 1000),
                    new Date(),
                ),
            },
            order: { changedAt: 'DESC' },
            take: 100,
        });

        return history.map(h => ({
            date: h.changedAt,
            type: h.changeType,
            cellId: h.h3Index,
        }));
    }

    /**
     * Get leaderboard trends
     */
    async getLeaderboardTrends(city: string, days: number = 7): Promise<any> {
        // Would track rank changes over time
        return {
            topPlayers: [],
            rankChanges: [],
            newEntries: [],
        };
    }
}
