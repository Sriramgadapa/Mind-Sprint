import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../entities/player.entity';

export enum AchievementType {
    FIRST_CLAIM = 'first_claim',
    MARATHON_WALKER = 'marathon_walker', // 100km walked
    CARTOGRAPHER = 'cartographer', // 1000 cells claimed
    DEFENDER = 'defender', // 30-day defense streak
    CONQUEROR = 'conqueror', // 500 enemy cells captured
    EXPLORER = 'explorer', // Visit 10 different cities
    EARLY_BIRD = 'early_bird', // Walk before 6 AM
    NIGHT_OWL = 'night_owl', // Walk after 10 PM
    WEEKEND_WARRIOR = 'weekend_warrior', // 50km in one weekend
    SOCIAL_BUTTERFLY = 'social_butterfly', // 10 friends added
    CHALLENGER = 'challenger', // Win 5 challenges
    TERRITORY_KING = 'territory_king', // Top 10 in city leaderboard
}

interface Achievement {
    id: AchievementType;
    name: string;
    description: string;
    icon: string;
    requirement: number;
    reward: number; // XP points
}

const ACHIEVEMENTS: Achievement[] = [
    {
        id: AchievementType.FIRST_CLAIM,
        name: 'First Steps',
        description: 'Claim your first territory',
        icon: '🎯',
        requirement: 1,
        reward: 100,
    },
    {
        id: AchievementType.MARATHON_WALKER,
        name: 'Marathon Walker',
        description: 'Walk 100 kilometers total',
        icon: '🏃',
        requirement: 100000,
        reward: 1000,
    },
    {
        id: AchievementType.CARTOGRAPHER,
        name: 'Cartographer',
        description: 'Claim 1000 cells',
        icon: '🗺️',
        requirement: 1000,
        reward: 2000,
    },
    {
        id: AchievementType.DEFENDER,
        name: 'Loyal Defender',
        description: 'Maintain a 30-day defense streak',
        icon: '🛡️',
        requirement: 30,
        reward: 1500,
    },
    {
        id: AchievementType.CONQUEROR,
        name: 'Conqueror',
        description: 'Capture 500 enemy cells',
        icon: '⚔️',
        requirement: 500,
        reward: 2500,
    },
    {
        id: AchievementType.EXPLORER,
        name: 'World Explorer',
        description: 'Visit 10 different cities',
        icon: '🌍',
        requirement: 10,
        reward: 800,
    },
    {
        id: AchievementType.EARLY_BIRD,
        name: 'Early Bird',
        description: 'Walk before 6 AM',
        icon: '🌅',
        requirement: 1,
        reward: 200,
    },
    {
        id: AchievementType.NIGHT_OWL,
        name: 'Night Owl',
        description: 'Walk after 10 PM',
        icon: '🦉',
        requirement: 1,
        reward: 200,
    },
    {
        id: AchievementType.WEEKEND_WARRIOR,
        name: 'Weekend Warrior',
        description: 'Walk 50km in one weekend',
        icon: '💪',
        requirement: 50000,
        reward: 1200,
    },
    {
        id: AchievementType.SOCIAL_BUTTERFLY,
        name: 'Social Butterfly',
        description: 'Add 10 friends',
        icon: '🦋',
        requirement: 10,
        reward: 500,
    },
    {
        id: AchievementType.CHALLENGER,
        name: 'Challenge Master',
        description: 'Win 5 challenges',
        icon: '🏆',
        requirement: 5,
        reward: 1000,
    },
    {
        id: AchievementType.TERRITORY_KING,
        name: 'Territory King',
        description: 'Reach top 10 in city leaderboard',
        icon: '👑',
        requirement: 1,
        reward: 3000,
    },
];

@Injectable()
export class AchievementService {
    constructor(
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
    ) { }

    async checkAchievements(playerId: string, stats: any): Promise<Achievement[]> {
        const unlockedAchievements: Achievement[] = [];

        // Check each achievement
        for (const achievement of ACHIEVEMENTS) {
            const isUnlocked = await this.isAchievementUnlocked(playerId, achievement, stats);
            if (isUnlocked) {
                unlockedAchievements.push(achievement);
            }
        }

        return unlockedAchievements;
    }

    private async isAchievementUnlocked(
        playerId: string,
        achievement: Achievement,
        stats: any,
    ): Promise<boolean> {
        switch (achievement.id) {
            case AchievementType.FIRST_CLAIM:
                return stats.totalCells >= 1;
            case AchievementType.MARATHON_WALKER:
                return stats.totalDistance >= 100000;
            case AchievementType.CARTOGRAPHER:
                return stats.totalCells >= 1000;
            case AchievementType.DEFENDER:
                return stats.defenseStreak >= 30;
            case AchievementType.CONQUEROR:
                return stats.enemyCellsCaptured >= 500;
            case AchievementType.EXPLORER:
                return stats.citiesVisited >= 10;
            case AchievementType.WEEKEND_WARRIOR:
                return stats.weekendDistance >= 50000;
            case AchievementType.SOCIAL_BUTTERFLY:
                return stats.friendsCount >= 10;
            case AchievementType.CHALLENGER:
                return stats.challengesWon >= 5;
            case AchievementType.TERRITORY_KING:
                return stats.cityRank <= 10;
            default:
                return false;
        }
    }

    getAllAchievements(): Achievement[] {
        return ACHIEVEMENTS;
    }

    getAchievementById(id: AchievementType): Achievement | undefined {
        return ACHIEVEMENTS.find(a => a.id === id);
    }
}
