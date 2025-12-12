import { Controller, Get, Post, Param, Query, Body } from '@nestjs/common';
import { AnnouncementService, AnnouncementScope } from '../services/announcement.service';
import { Public } from '../auth/jwt-auth.guard';

@Controller('announcements')
export class AnnouncementController {
    constructor(private announcementService: AnnouncementService) { }

    /**
     * Get recent announcements for a region
     */
    @Get('region/:scope/:region')
    @Public()
    async getRegionalAnnouncements(
        @Param('scope') scope: AnnouncementScope,
        @Param('region') region: string,
        @Query('limit') limit?: number,
    ) {
        const announcements = this.announcementService.getRecentAnnouncements(
            scope,
            region,
            limit ? parseInt(limit.toString()) : 20,
        );

        return {
            success: true,
            announcements,
        };
    }

    /**
     * Get global announcements
     */
    @Get('global')
    @Public()
    async getGlobalAnnouncements(@Query('limit') limit?: number) {
        const announcements = this.announcementService.getGlobalAnnouncements(
            limit ? parseInt(limit.toString()) : 10,
        );

        return {
            success: true,
            announcements,
        };
    }

    /**
     * Get personalized announcement feed for player
     */
    @Get('feed/:playerId')
    async getPlayerFeed(
        @Param('playerId') playerId: string,
        @Query('city') city: string,
        @Query('state') state: string,
        @Query('country') country: string,
    ) {
        const feed = await this.announcementService.getPlayerFeed(
            playerId,
            city,
            state,
            country,
        );

        return {
            success: true,
            feed,
        };
    }

    /**
     * Create custom announcement (admin only)
     */
    @Post('custom')
    async createCustomAnnouncement(
        @Body()
        body: {
            message: string;
            icon: string;
            scope: AnnouncementScope;
            region: string;
            priority?: number;
        },
    ) {
        await this.announcementService.createCustomAnnouncement(
            body.message,
            body.icon,
            body.scope,
            body.region,
            body.priority,
        );

        return {
            success: true,
            message: 'Announcement created',
        };
    }
}
