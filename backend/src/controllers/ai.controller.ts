import { Controller, Post, Get, Body, Param, Query } from '@nestjs/common';
import { AIChatbotService } from '../services/ai-chatbot.service';
import { AIRecommendationService } from '../services/ai-recommendation.service';

@Controller('ai')
export class AIController {
    constructor(
        private chatbotService: AIChatbotService,
        private recommendationService: AIRecommendationService,
    ) { }

    /**
     * Chat with AI assistant
     */
    @Post('chat')
    async chat(
        @Body() body: { playerId: string; message: string; context?: any },
    ) {
        const response = await this.chatbotService.chat(
            body.playerId,
            body.message,
            body.context,
        );

        return {
            success: true,
            response,
        };
    }

    /**
     * Get coaching tips
     */
    @Get('coaching/:playerId')
    async getCoachingTips(
        @Param('playerId') playerId: string,
        @Query() stats: any,
    ) {
        const tips = await this.chatbotService.getCoachingTips(playerId, stats);

        return {
            success: true,
            tips,
        };
    }

    /**
     * Get personalized recommendations
     */
    @Get('recommendations/:playerId')
    async getRecommendations(@Param('playerId') playerId: string) {
        const recommendations = await this.recommendationService.getPersonalizedRecommendations(
            playerId,
        );

        return {
            success: true,
            recommendations,
        };
    }

    /**
     * Get optimal walking time prediction
     */
    @Get('predict-time/:playerId')
    async predictOptimalTime(@Param('playerId') playerId: string) {
        const prediction = await this.recommendationService.predictOptimalWalkingTime(
            playerId,
        );

        return {
            success: true,
            prediction,
        };
    }

    /**
     * Find optimal opponents for challenges
     */
    @Get('opponents/:playerId')
    async findOpponents(@Param('playerId') playerId: string) {
        const opponents = await this.recommendationService.findOptimalOpponents(
            playerId,
        );

        return {
            success: true,
            opponents,
        };
    }

    /**
     * Generate smart route
     */
    @Post('route/generate')
    async generateRoute(
        @Body()
        body: {
            playerId: string;
            location: { lat: number; lon: number };
            goal: 'explore' | 'defend' | 'conquer';
        },
    ) {
        const route = await this.chatbotService.generateSmartRoute(
            body.playerId,
            body.location,
            body.goal,
        );

        return {
            success: true,
            route,
        };
    }
}
