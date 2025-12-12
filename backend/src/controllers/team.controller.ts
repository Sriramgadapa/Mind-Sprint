import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { TeamService } from '../services/team.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('teams')
@UseGuards(JwtAuthGuard)
export class TeamController {
    constructor(private teamService: TeamService) { }

    @Post()
    async createTeam(@Body() body: { creatorId: string; name: string; description?: string }) {
        return await this.teamService.createTeam(body.creatorId, body.name, body.description);
    }

    @Post(':teamId/join')
    async joinTeam(@Param('teamId') teamId: string, @Body() body: { playerId: string }) {
        return await this.teamService.joinTeam(teamId, body.playerId);
    }

    @Delete(':teamId/leave')
    async leaveTeam(@Param('teamId') teamId: string, @Body() body: { playerId: string }) {
        return await this.teamService.leaveTeam(teamId, body.playerId);
    }

    @Get(':teamId')
    async getTeam(@Param('teamId') teamId: string) {
        return await this.teamService.getTeam(teamId);
    }

    @Get(':teamId/members')
    async getTeamMembers(@Param('teamId') teamId: string) {
        return await this.teamService.getTeamMembers(teamId);
    }

    @Get('leaderboard/top')
    async getTopTeams() {
        return await this.teamService.getTopTeams(100);
    }

    @Put(':teamId/leader')
    async transferLeadership(
        @Param('teamId') teamId: string,
        @Body() body: { currentLeaderId: string; newLeaderId: string },
    ) {
        return await this.teamService.transferLeadership(
            teamId,
            body.currentLeaderId,
            body.newLeaderId,
        );
    }
}
