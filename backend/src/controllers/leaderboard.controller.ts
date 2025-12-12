import { Controller, Get, Param, Query } from '@nestjs/common';
import { LeaderboardService } from '../services/leaderboard.service';
import { Public } from '../auth/jwt-auth.guard';

@Controller('leaderboard')
export class LeaderboardController {
    constructor(private leaderboardService: LeaderboardService) { }

    @Get('global')
    @Public()
    async getGlobalLeaderboard(@Query('limit') limit?: string) {
        const leaderboard = await this.leaderboardService.getGlobalLeaderboard(
            limit ? parseInt(limit) : 100,
        );

        return {
            success: true,
            leaderboard,
            count: leaderboard.length,
        };
    }

    @Get('city/:city')
    @Public()
    async getCityLeaderboard(
        @Param('city') city: string,
        @Query('limit') limit?: string,
    ) {
        const leaderboard = await this.leaderboardService.getCityLeaderboard(
            city,
            limit ? parseInt(limit) : 100,
        );

        return {
            success: true,
            city,
            leaderboard,
            count: leaderboard.length,
        };
    }

    @Get('rank/:playerId')
    @Public()
    async getPlayerRank(@Param('playerId') playerId: string) {
        const rank = await this.leaderboardService.getPlayerRank(playerId);

        return {
            success: true,
            playerId,
            rank,
        };
    }
}
