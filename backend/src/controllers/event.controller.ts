import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { EventService } from '../services/event.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class EventController {
    constructor(private eventService: EventService) { }

    @Post()
    async createEvent(@Body() body: any) {
        return await this.eventService.createEvent(body);
    }

    @Post(':eventId/join')
    async joinEvent(@Param('eventId') eventId: string, @Body() body: { playerId: string }) {
        return await this.eventService.joinEvent(eventId, body.playerId);
    }

    @Get('active')
    async getActiveEvents() {
        return await this.eventService.getActiveEvents();
    }

    @Get('upcoming')
    async getUpcomingEvents() {
        return await this.eventService.getUpcomingEvents();
    }

    @Get(':eventId/leaderboard')
    async getEventLeaderboard(@Param('eventId') eventId: string, @Query('limit') limit?: number) {
        return await this.eventService.getEventLeaderboard(eventId, limit || 100);
    }

    @Post(':eventId/end')
    async endEvent(@Param('eventId') eventId: string) {
        return await this.eventService.endEvent(eventId);
    }
}
