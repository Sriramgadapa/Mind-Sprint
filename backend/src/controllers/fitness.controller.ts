import { Controller, Get, Post, Put, Param, Body, UseGuards, Query } from '@nestjs/common';
import { FitnessService } from '../services/fitness.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('fitness')
@UseGuards(JwtAuthGuard)
export class FitnessController {
    constructor(private fitnessService: FitnessService) { }

    /**
     * Track fitness activity
     */
    @Post('track')
    async trackActivity(
        @Body() body: {
            playerId: string;
            steps: number;
            distance: number;
            duration: number;
            weight?: number;
        },
    ) {
        return await this.fitnessService.trackActivity(
            body.playerId,
            body.steps,
            body.distance,
            body.duration,
            body.weight,
        );
    }

    /**
     * Get daily fitness summary
     */
    @Get('summary/daily/:playerId')
    async getDailySummary(
        @Param('playerId') playerId: string,
        @Query('goals') goals?: string,
    ) {
        const parsedGoals = goals ? JSON.parse(goals) : undefined;
        return await this.fitnessService.getDailySummary(playerId, parsedGoals);
    }

    /**
     * Get weekly fitness stats
     */
    @Get('stats/weekly/:playerId')
    async getWeeklyStats(@Param('playerId') playerId: string) {
        return await this.fitnessService.getWeeklyStats(playerId);
    }

    /**
     * Check daily goal
     */
    @Get('goal/check/:playerId')
    async checkDailyGoal(
        @Param('playerId') playerId: string,
        @Query('goals') goals: string,
    ) {
        const parsedGoals = JSON.parse(goals);
        const achieved = await this.fitnessService.checkDailyGoal(playerId, parsedGoals);
        return { achieved };
    }

    /**
     * Get fitness leaderboard
     */
    @Get('leaderboard')
    async getFitnessLeaderboard(
        @Query('timeframe') timeframe: 'daily' | 'weekly' | 'monthly' = 'weekly',
        @Query('limit') limit: number = 100,
    ) {
        return await this.fitnessService.getFitnessLeaderboard(timeframe, limit);
    }

    /**
     * Start workout session
     */
    @Post('workout/start')
    async startWorkout(@Body() body: { playerId: string }) {
        return await this.fitnessService.startWorkoutSession(body.playerId);
    }

    /**
     * End workout session
     */
    @Post('workout/end')
    async endWorkout(
        @Body() body: {
            sessionId: string;
            playerId: string;
            steps: number;
            distance: number;
            route: any[];
        },
    ) {
        const session = {
            id: body.sessionId,
            playerId: body.playerId,
            startTime: new Date(), // Will be replaced
            endTime: null,
            steps: 0,
            distance: 0,
            calories: 0,
            route: [],
            cellsClaimed: 0,
            avgPace: 0,
        };

        return await this.fitnessService.endWorkoutSession(session, {
            steps: body.steps,
            distance: body.distance,
            route: body.route,
        });
    }

    /**
     * Get fitness streak
     */
    @Get('streak/:playerId')
    async getFitnessStreak(
        @Param('playerId') playerId: string,
        @Query('goals') goals: string,
    ) {
        const parsedGoals = JSON.parse(goals);
        const streak = await this.fitnessService.getFitnessStreak(playerId, parsedGoals);
        return { streak };
    }
}
