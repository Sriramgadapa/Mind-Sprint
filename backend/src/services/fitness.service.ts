import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../entities/player.entity';
import { NotificationService } from './notification.service';

export interface FitnessMetrics {
    playerId: string;
    date: Date;
    steps: number;
    distance: number; // meters
    calories: number;
    activeMinutes: number;
    heartRateAvg?: number;
    paceAvg?: number; // seconds per km
}

export interface FitnessGoals {
    dailySteps: number; // default: 10000
    weeklyDistance: number; // km, default: 30
    weeklyCalories: number; // default: 3500
    activeMinutesPerDay: number; // default: 30
}

export interface WorkoutSession {
    id: string;
    playerId: string;
    startTime: Date;
    endTime: Date;
    steps: number;
    distance: number;
    calories: number;
    route: { lat: number; lng: number }[];
    cellsClaimed: number;
    avgPace: number;
    avgHeartRate?: number;
}

export interface DailySummary {
    steps: number;
    distance: number;
    calories: number;
    activeMinutes: number;
    goalProgress: {
        steps: number; // percentage
        distance: number;
        calories: number;
    };
    territoriesGained: number;
    rank: number;
}

@Injectable()
export class FitnessService {
    private readonly logger = new Logger(FitnessService.name);
    private metricsCache: Map<string, FitnessMetrics[]> = new Map();

    constructor(
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
        private notificationService: NotificationService,
    ) { }

    /**
     * Calculate calories burned from walking
     * Formula: Calories = (MET × weight_kg × duration_hours)
     * Walking MET values: Slow (2.5), Moderate (3.5), Brisk (4.5)
     */
    calculateCalories(
        distance: number, // meters
        duration: number, // seconds
        weight: number = 70, // kg, default average
    ): number {
        const hours = duration / 3600;
        const speed = (distance / 1000) / hours; // km/h

        let met = 3.5; // Moderate pace default
        if (speed < 4) met = 2.5; // Slow walk
        else if (speed > 5.5) met = 4.5; // Brisk walk/light jog

        const calories = met * weight * hours;
        return Math.round(calories);
    }

    /**
     * Calculate average pace (min/km)
     */
    calculatePace(distance: number, duration: number): number {
        if (distance === 0) return 0;
        const km = distance / 1000;
        const minutes = duration / 60;
        return minutes / km;
    }

    /**
     * Track fitness activity
     */
    async trackActivity(
        playerId: string,
        steps: number,
        distance: number,
        duration: number,
        weight?: number,
    ): Promise<FitnessMetrics> {
        const calories = this.calculateCalories(distance, duration, weight);
        const activeMinutes = Math.floor(duration / 60);
        const paceAvg = this.calculatePace(distance, duration);

        const metrics: FitnessMetrics = {
            playerId,
            date: new Date(),
            steps,
            distance,
            calories,
            activeMinutes,
            paceAvg,
        };

        // Store in cache
        const playerMetrics = this.metricsCache.get(playerId) || [];
        playerMetrics.push(metrics);
        this.metricsCache.set(playerId, playerMetrics);

        // Check for milestones
        await this.checkMilestones(playerId, metrics);

        this.logger.log(`Tracked activity for ${playerId}: ${steps} steps, ${calories} cal`);
        return metrics;
    }

    /**
     * Get daily fitness summary
     */
    async getDailySummary(playerId: string, goals?: FitnessGoals): Promise<DailySummary> {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const metrics = this.metricsCache.get(playerId) || [];
        const todayMetrics = metrics.filter(m => {
            const metricDate = new Date(m.date);
            metricDate.setHours(0, 0, 0, 0);
            return metricDate.getTime() === today.getTime();
        });

        const totalSteps = todayMetrics.reduce((sum, m) => sum + m.steps, 0);
        const totalDistance = todayMetrics.reduce((sum, m) => sum + m.distance, 0);
        const totalCalories = todayMetrics.reduce((sum, m) => sum + m.calories, 0);
        const totalActiveMinutes = todayMetrics.reduce((sum, m) => sum + m.activeMinutes, 0);

        const defaultGoals: FitnessGoals = {
            dailySteps: 10000,
            weeklyDistance: 30,
            weeklyCalories: 3500,
            activeMinutesPerDay: 30,
        };

        const activeGoals = goals || defaultGoals;

        return {
            steps: totalSteps,
            distance: totalDistance,
            calories: totalCalories,
            activeMinutes: totalActiveMinutes,
            goalProgress: {
                steps: Math.min(100, (totalSteps / activeGoals.dailySteps) * 100),
                distance: Math.min(100, (totalDistance / 1000 / (activeGoals.weeklyDistance / 7)) * 100),
                calories: Math.min(100, (totalCalories / (activeGoals.weeklyCalories / 7)) * 100),
            },
            territoriesGained: 0, // Will be updated by territory service
            rank: 0, // Will be updated by leaderboard service
        };
    }

    /**
     * Get weekly fitness stats
     */
    async getWeeklyStats(playerId: string) {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);

        const metrics = this.metricsCache.get(playerId) || [];
        const weekMetrics = metrics.filter(m => new Date(m.date) >= weekAgo);

        const totalSteps = weekMetrics.reduce((sum, m) => sum + m.steps, 0);
        const totalDistance = weekMetrics.reduce((sum, m) => sum + m.distance, 0);
        const totalCalories = weekMetrics.reduce((sum, m) => sum + m.calories, 0);
        const totalActiveMinutes = weekMetrics.reduce((sum, m) => sum + m.activeMinutes, 0);

        return {
            totalSteps,
            totalDistance: totalDistance / 1000, // km
            totalCalories,
            totalActiveMinutes,
            avgDailySteps: Math.round(totalSteps / 7),
            avgDailyDistance: Math.round((totalDistance / 1000) / 7 * 10) / 10, // km, 1 decimal
            avgDailyCalories: Math.round(totalCalories / 7),
            daysActive: new Set(weekMetrics.map(m => m.date.toDateString())).size,
        };
    }

    /**
     * Check if daily goal achieved
     */
    async checkDailyGoal(
        playerId: string,
        goals: FitnessGoals,
    ): Promise<boolean> {
        const summary = await this.getDailySummary(playerId, goals);
        const goalAchieved = summary.steps >= goals.dailySteps;

        if (goalAchieved) {
            await this.notificationService.sendNotification(
                playerId,
                'daily_reward' as any,
                '🎉 Daily Goal Achieved!',
                `You crushed your ${goals.dailySteps} step goal! Keep it up!`,
                { steps: summary.steps, calories: summary.calories },
            );
        }

        return goalAchieved;
    }

    /**
     * Check for fitness milestones
     */
    private async checkMilestones(playerId: string, metrics: FitnessMetrics) {
        const summary = await this.getDailySummary(playerId);

        // Step milestones
        const stepMilestones = [1000, 5000, 10000, 15000, 20000];
        for (const milestone of stepMilestones) {
            if (summary.steps >= milestone && summary.steps - metrics.steps < milestone) {
                await this.notificationService.sendNotification(
                    playerId,
                    'achievement_unlocked' as any,
                    `${milestone} Steps Milestone!`,
                    this.getStepMilestoneMessage(milestone),
                    { steps: summary.steps },
                );
            }
        }

        // Calorie milestones
        const calorieMilestones = [100, 500, 1000];
        for (const milestone of calorieMilestones) {
            if (summary.calories >= milestone && summary.calories - metrics.calories < milestone) {
                await this.notificationService.sendNotification(
                    playerId,
                    'achievement_unlocked' as any,
                    `${milestone} Calories Burned!`,
                    `You've burned ${milestone} calories today! 🔥`,
                    { calories: summary.calories },
                );
            }
        }
    }

    /**
     * Get motivational message for step milestone
     */
    private getStepMilestoneMessage(steps: number): string {
        const messages = {
            1000: "Great start! Keep moving! 👟",
            5000: "Halfway to your goal! You're crushing it! 💪",
            10000: "Daily goal achieved! You're a fitness champion! 🏆",
            15000: "Above and beyond! Incredible dedication! ⭐",
            20000: "Fitness legend! You're unstoppable! 🚀",
        };
        return messages[steps] || "Amazing progress!";
    }

    /**
     * Get fitness leaderboard (steps-based)
     */
    async getFitnessLeaderboard(
        timeframe: 'daily' | 'weekly' | 'monthly' = 'weekly',
        limit: number = 100,
    ) {
        const allPlayers = Array.from(this.metricsCache.keys());
        const leaderboard = [];

        for (const playerId of allPlayers) {
            let totalSteps = 0;

            if (timeframe === 'daily') {
                const summary = await this.getDailySummary(playerId);
                totalSteps = summary.steps;
            } else if (timeframe === 'weekly') {
                const stats = await this.getWeeklyStats(playerId);
                totalSteps = stats.totalSteps;
            }

            const player = await this.playerRepo.findOne({ where: { id: playerId } });

            if (player && totalSteps > 0) {
                leaderboard.push({
                    playerId,
                    username: player.username,
                    displayName: player.displayName || player.username,
                    steps: totalSteps,
                    rank: 0,
                });
            }
        }

        // Sort by steps
        leaderboard.sort((a, b) => b.steps - a.steps);

        // Assign ranks
        leaderboard.forEach((entry, index) => {
            entry.rank = index + 1;
        });

        return leaderboard.slice(0, limit);
    }

    /**
     * Start workout session
     */
    async startWorkoutSession(playerId: string): Promise<WorkoutSession> {
        const session: WorkoutSession = {
            id: `workout_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            playerId,
            startTime: new Date(),
            endTime: null,
            steps: 0,
            distance: 0,
            calories: 0,
            route: [],
            cellsClaimed: 0,
            avgPace: 0,
        };

        this.logger.log(`Workout session started for ${playerId}`);
        return session;
    }

    /**
     * End workout session
     */
    async endWorkoutSession(
        session: WorkoutSession,
        finalStats: { steps: number; distance: number; route: any[] },
    ): Promise<WorkoutSession> {
        session.endTime = new Date();
        session.steps = finalStats.steps;
        session.distance = finalStats.distance;
        session.route = finalStats.route;

        const duration = (session.endTime.getTime() - session.startTime.getTime()) / 1000;
        session.calories = this.calculateCalories(session.distance, duration);
        session.avgPace = this.calculatePace(session.distance, duration);

        // Track the activity
        await this.trackActivity(
            session.playerId,
            session.steps,
            session.distance,
            duration,
        );

        this.logger.log(`Workout session ended for ${session.playerId}: ${session.steps} steps, ${session.calories} cal`);
        return session;
    }

    /**
     * Get player's fitness streak (consecutive days with goal met)
     */
    async getFitnessStreak(playerId: string, goals: FitnessGoals): Promise<number> {
        const metrics = this.metricsCache.get(playerId) || [];

        // Group by date
        const dailySteps = new Map<string, number>();
        metrics.forEach(m => {
            const dateKey = m.date.toDateString();
            dailySteps.set(dateKey, (dailySteps.get(dateKey) || 0) + m.steps);
        });

        // Check consecutive days from today backwards
        let streak = 0;
        let currentDate = new Date();

        while (true) {
            const dateKey = currentDate.toDateString();
            const steps = dailySteps.get(dateKey) || 0;

            if (steps >= goals.dailySteps) {
                streak++;
                currentDate.setDate(currentDate.getDate() - 1);
            } else {
                break;
            }
        }

        return streak;
    }
}
