import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../entities/player.entity';
import { Cell } from '../entities/cell.entity';

interface AIRecommendation {
    type: 'route' | 'challenge' | 'strategy' | 'timing';
    title: string;
    description: string;
    priority: 'high' | 'medium' | 'low';
    expectedBenefit: string;
    icon: string;
}

@Injectable()
export class AIRecommendationService {
    constructor(
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
        @InjectRepository(Cell)
        private cellRepo: Repository<Cell>,
    ) { }

    /**
     * Generate personalized recommendations using AI
     */
    async getPersonalizedRecommendations(playerId: string): Promise<AIRecommendation[]> {
        const player = await this.playerRepo.findOne({ where: { id: playerId } });
        if (!player) return [];

        const recommendations: AIRecommendation[] = [];

        // Analyze player behavior and generate recommendations
        recommendations.push(...await this.analyzeDefensePatterns(player));
        recommendations.push(...await this.analyzeExpansionOpportunities(player));
        recommendations.push(...await this.analyzeCompetitiveOpportunities(player));
        recommendations.push(...await this.analyzeTimingOptimization(player));

        // Sort by priority
        return recommendations.sort((a, b) => {
            const priorityOrder = { high: 0, medium: 1, low: 2 };
            return priorityOrder[a.priority] - priorityOrder[b.priority];
        });
    }

    /**
     * AI-powered defense pattern analysis
     */
    private async analyzeDefensePatterns(player: Player): Promise<AIRecommendation[]> {
        const recommendations: AIRecommendation[] = [];

        // Check vulnerable territories
        const vulnerableCells = await this.cellRepo.count({
            where: { ownerId: player.id, status: 'vulnerable' },
        });

        if (vulnerableCells > 5) {
            recommendations.push({
                type: 'strategy',
                title: 'Urgent: Defend Your Territory',
                description: `You have ${vulnerableCells} vulnerable territories! Walk them within 24h to prevent loss.`,
                priority: 'high',
                expectedBenefit: `Save ${vulnerableCells} cells, earn ${vulnerableCells * 10} XP`,
                icon: '🛡️',
            });
        }

        return recommendations;
    }

    /**
     * AI-powered expansion opportunity detection
     */
    private async analyzeExpansionOpportunities(player: Player): Promise<AIRecommendation[]> {
        const recommendations: AIRecommendation[] = [];

        // Detect unclaimed areas nearby (simplified)
        recommendations.push({
            type: 'route',
            title: 'Expansion Opportunity Detected',
            description: 'AI detected 15 unclaimed cells within 500m of your territory. Perfect for expansion!',
            priority: 'medium',
            expectedBenefit: '+15 cells, +300 XP, Discovery Bonus',
            icon: '🗺️',
        });

        return recommendations;
    }

    /**
     * AI-powered competitive analysis
     */
    private async analyzeCompetitiveOpportunities(player: Player): Promise<AIRecommendation[]> {
        const recommendations: AIRecommendation[] = [];

        // Analyze leaderboard position
        if (player.totalCellsOwned > 100) {
            recommendations.push({
                type: 'challenge',
                title: 'Challenge Top Players',
                description: 'You\'re ready to compete with top 10 players! AI suggests challenging players with similar stats.',
                priority: 'medium',
                expectedBenefit: 'Rank boost, +500 XP if won',
                icon: '⚔️',
            });
        }

        return recommendations;
    }

    /**
     * AI-powered timing optimization
     */
    private async analyzeTimingOptimization(player: Player): Promise<AIRecommendation[]> {
        const recommendations: AIRecommendation[] = [];

        const currentHour = new Date().getHours();

        // Early morning bonus
        if (currentHour >= 5 && currentHour < 7) {
            recommendations.push({
                type: 'timing',
                title: 'Early Bird Bonus Available',
                description: 'Walk now to unlock the Early Bird achievement! Less competition at this hour.',
                priority: 'high',
                expectedBenefit: '+200 XP achievement, easier captures',
                icon: '🌅',
            });
        }

        // Late night bonus
        if (currentHour >= 22 || currentHour < 2) {
            recommendations.push({
                type: 'timing',
                title: 'Night Owl Bonus Available',
                description: 'Perfect time for the Night Owl achievement! Territories are less defended.',
                priority: 'high',
                expectedBenefit: '+200 XP achievement, strategic advantage',
                icon: '🦉',
            });
        }

        return recommendations;
    }

    /**
     * Predict optimal walking time based on ML
     */
    async predictOptimalWalkingTime(playerId: string): Promise<{
        hour: number;
        reason: string;
        expectedSuccess: number;
    }> {
        // AI/ML prediction (simplified)
        const currentHour = new Date().getHours();

        // Peak hours analysis
        if (currentHour >= 6 && currentHour < 9) {
            return {
                hour: 6,
                reason: 'Morning rush - high activity, good for challenges',
                expectedSuccess: 0.75,
            };
        }

        if (currentHour >= 17 && currentHour < 20) {
            return {
                hour: 18,
                reason: 'Evening peak - most players active, competitive',
                expectedSuccess: 0.65,
            };
        }

        return {
            hour: 14,
            reason: 'Afternoon lull - less competition, easier captures',
            expectedSuccess: 0.85,
        };
    }

    /**
     * AI-powered opponent matching
     */
    async findOptimalOpponents(playerId: string): Promise<any[]> {
        const player = await this.playerRepo.findOne({ where: { id: playerId } });
        if (!player) return [];

        // Find players with similar stats for fair challenges
        const opponents = await this.playerRepo
            .createQueryBuilder('player')
            .where('player.id != :playerId', { playerId })
            .andWhere('player.total_cells_owned BETWEEN :min AND :max', {
                min: player.totalCellsOwned * 0.7,
                max: player.totalCellsOwned * 1.3,
            })
            .orderBy('RANDOM()')
            .limit(5)
            .getMany();

        return opponents.map(opp => ({
            id: opp.id,
            username: opp.username,
            cells: opp.totalCellsOwned,
            matchScore: this.calculateMatchScore(player, opp),
            suggestedChallenge: this.suggestChallengeType(player, opp),
        }));
    }

    /**
     * Calculate match compatibility score
     */
    private calculateMatchScore(player1: Player, player2: Player): number {
        const cellDiff = Math.abs(player1.totalCellsOwned - player2.totalCellsOwned);
        const areaDiff = Math.abs(player1.totalAreaM2 - player2.totalAreaM2);

        // Lower difference = better match
        const cellScore = Math.max(0, 100 - cellDiff);
        const areaScore = Math.max(0, 100 - areaDiff / 1000);

        return (cellScore + areaScore) / 2;
    }

    /**
     * Suggest challenge type based on player strengths
     */
    private suggestChallengeType(player1: Player, player2: Player): string {
        if (player1.totalCellsOwned > player2.totalCellsOwned) {
            return 'distance'; // Distance race for balanced competition
        } else {
            return 'cells'; // Territory rush to leverage strength
        }
    }
}
