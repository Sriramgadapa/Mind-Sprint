import { Controller, Get, Post, Put, Param, Body, Query, UseGuards } from '@nestjs/common';
import { QuestService } from '../services/quest.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('quests')
@UseGuards(JwtAuthGuard)
export class QuestController {
    constructor(private questService: QuestService) { }

    @Get('active')
    async getActiveQuests() {
        return await this.questService.getActiveQuests();
    }

    @Get('player/:playerId')
    async getPlayerQuests(@Param('playerId') playerId: string, @Query('status') status?: string) {
        return await this.questService.getPlayerQuests(playerId, status);
    }

    @Post(':questId/assign')
    async assignQuest(@Param('questId') questId: string, @Body() body: { playerId: string }) {
        return await this.questService.assignQuestToPlayer(questId, body.playerId);
    }

    @Put(':questId/progress')
    async updateProgress(
        @Param('questId') questId: string,
        @Body() body: { playerId: string; progress: number },
    ) {
        return await this.questService.updateQuestProgress(questId, body.playerId, body.progress);
    }

    @Post(':questId/claim')
    async claimReward(@Param('questId') questId: string, @Body() body: { playerId: string }) {
        return await this.questService.claimReward(questId, body.playerId);
    }
}
