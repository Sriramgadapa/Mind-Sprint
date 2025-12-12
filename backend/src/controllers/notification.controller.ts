import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { NotificationService } from '../services/notification.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationController {
    constructor(private notificationService: NotificationService) { }

    @Get(':playerId')
    async getNotifications(
        @Param('playerId') playerId: string,
        @Body() body?: { unreadOnly?: boolean },
    ) {
        return await this.notificationService.getNotifications(
            playerId,
            body?.unreadOnly,
        );
    }

    @Get(':playerId/unread-count')
    async getUnreadCount(@Param('playerId') playerId: string) {
        const count = await this.notificationService.getUnreadCount(playerId);
        return { count };
    }

    @Put(':playerId/read/:notificationId')
    async markAsRead(
        @Param('playerId') playerId: string,
        @Param('notificationId') notificationId: string,
    ) {
        await this.notificationService.markAsRead(playerId, notificationId);
        return { message: 'Notification marked as read' };
    }

    @Put(':playerId/read-all')
    async markAllAsRead(@Param('playerId') playerId: string) {
        await this.notificationService.markAllAsRead(playerId);
        return { message: 'All notifications marked as read' };
    }

    @Delete(':playerId/:notificationId')
    async deleteNotification(
        @Param('playerId') playerId: string,
        @Param('notificationId') notificationId: string,
    ) {
        await this.notificationService.deleteNotification(playerId, notificationId);
        return { message: 'Notification deleted' };
    }
}
