import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../entities/player.entity';

export enum NotificationType {
    TERRITORY_CAPTURED = 'territory_captured',
    TERRITORY_LOST = 'territory_lost',
    ACHIEVEMENT_UNLOCKED = 'achievement_unlocked',
    CHALLENGE_RECEIVED = 'challenge_received',
    CHALLENGE_COMPLETED = 'challenge_completed',
    FRIEND_REQUEST = 'friend_request',
    TEAM_INVITE = 'team_invite',
    LEVEL_UP = 'level_up',
    DAILY_REWARD = 'daily_reward',
    EVENT_STARTED = 'event_started',
    NEARBY_PLAYER = 'nearby_player',
}

export enum NotificationPriority {
    LOW = 'low',
    MEDIUM = 'medium',
    HIGH = 'high',
    URGENT = 'urgent',
}

interface Notification {
    id: string;
    playerId: string;
    type: NotificationType;
    priority: NotificationPriority;
    title: string;
    message: string;
    data?: any;
    read: boolean;
    createdAt: Date;
    expiresAt?: Date;
}

interface PushNotificationPayload {
    title: string;
    body: string;
    data?: any;
    badge?: number;
    sound?: string;
    priority?: 'high' | 'normal';
}

@Injectable()
export class NotificationService {
    private readonly logger = new Logger(NotificationService.name);
    private notifications: Map<string, Notification[]> = new Map();

    constructor(
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
    ) { }

    /**
     * Send notification to player
     */
    async sendNotification(
        playerId: string,
        type: NotificationType,
        title: string,
        message: string,
        data?: any,
        priority: NotificationPriority = NotificationPriority.MEDIUM,
    ): Promise<Notification> {
        const notification: Notification = {
            id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            playerId,
            type,
            priority,
            title,
            message,
            data,
            read: false,
            createdAt: new Date(),
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        };

        // Store notification
        const playerNotifications = this.notifications.get(playerId) || [];
        playerNotifications.push(notification);
        this.notifications.set(playerId, playerNotifications);

        // Send push notification if high priority
        if (priority === NotificationPriority.HIGH || priority === NotificationPriority.URGENT) {
            await this.sendPushNotification(playerId, {
                title,
                body: message,
                data,
                priority: priority === NotificationPriority.URGENT ? 'high' : 'normal',
            });
        }

        this.logger.log(`Notification sent to player ${playerId}: ${type}`);
        return notification;
    }

    /**
     * Send push notification (Firebase Cloud Messaging)
     */
    private async sendPushNotification(
        playerId: string,
        payload: PushNotificationPayload,
    ): Promise<void> {
        // TODO: Integrate with Firebase Cloud Messaging
        // For now, just log
        this.logger.log(`Push notification would be sent to ${playerId}: ${payload.title}`);

        // In production, this would be:
        // const player = await this.playerRepo.findOne({ where: { id: playerId } });
        // if (player.fcmToken) {
        //     await admin.messaging().send({
        //         token: player.fcmToken,
        //         notification: {
        //             title: payload.title,
        //             body: payload.body,
        //         },
        //         data: payload.data,
        //         android: { priority: payload.priority },
        //         apns: { payload: { aps: { badge: payload.badge } } },
        //     });
        // }
    }

    /**
     * Send email notification
     */
    async sendEmailNotification(
        playerId: string,
        subject: string,
        htmlContent: string,
    ): Promise<void> {
        const player = await this.playerRepo.findOne({ where: { id: playerId } });

        if (!player || !player.email) {
            this.logger.warn(`Cannot send email to player ${playerId}: no email found`);
            return;
        }

        // TODO: Integrate with SendGrid or AWS SES
        this.logger.log(`Email would be sent to ${player.email}: ${subject}`);

        // In production:
        // await sendgrid.send({
        //     to: player.email,
        //     from: 'noreply@mindsprint.com',
        //     subject,
        //     html: htmlContent,
        // });
    }

    /**
     * Get player notifications
     */
    async getNotifications(
        playerId: string,
        unreadOnly: boolean = false,
    ): Promise<Notification[]> {
        const notifications = this.notifications.get(playerId) || [];

        // Filter expired notifications
        const validNotifications = notifications.filter(
            n => !n.expiresAt || n.expiresAt > new Date(),
        );

        if (unreadOnly) {
            return validNotifications.filter(n => !n.read);
        }

        return validNotifications.sort((a, b) =>
            b.createdAt.getTime() - a.createdAt.getTime()
        );
    }

    /**
     * Mark notification as read
     */
    async markAsRead(playerId: string, notificationId: string): Promise<void> {
        const notifications = this.notifications.get(playerId) || [];
        const notification = notifications.find(n => n.id === notificationId);

        if (notification) {
            notification.read = true;
            this.logger.log(`Notification ${notificationId} marked as read`);
        }
    }

    /**
     * Mark all notifications as read
     */
    async markAllAsRead(playerId: string): Promise<void> {
        const notifications = this.notifications.get(playerId) || [];
        notifications.forEach(n => n.read = true);
        this.logger.log(`All notifications marked as read for player ${playerId}`);
    }

    /**
     * Delete notification
     */
    async deleteNotification(playerId: string, notificationId: string): Promise<void> {
        const notifications = this.notifications.get(playerId) || [];
        const filtered = notifications.filter(n => n.id !== notificationId);
        this.notifications.set(playerId, filtered);
    }

    /**
     * Get unread count
     */
    async getUnreadCount(playerId: string): Promise<number> {
        const notifications = await this.getNotifications(playerId, true);
        return notifications.length;
    }

    /**
     * Notify territory captured
     */
    async notifyTerritoryCaptured(
        playerId: string,
        capturedByPlayerId: string,
        cellCount: number,
    ): Promise<void> {
        const capturedBy = await this.playerRepo.findOne({
            where: { id: capturedByPlayerId }
        });

        await this.sendNotification(
            playerId,
            NotificationType.TERRITORY_LOST,
            'Territory Captured!',
            `${capturedBy?.username || 'A player'} captured ${cellCount} of your cells!`,
            { capturedByPlayerId, cellCount },
            NotificationPriority.HIGH,
        );
    }

    /**
     * Notify achievement unlocked
     */
    async notifyAchievementUnlocked(
        playerId: string,
        achievementName: string,
        reward: number,
    ): Promise<void> {
        await this.sendNotification(
            playerId,
            NotificationType.ACHIEVEMENT_UNLOCKED,
            'Achievement Unlocked!',
            `You unlocked "${achievementName}" and earned ${reward} XP!`,
            { achievementName, reward },
            NotificationPriority.MEDIUM,
        );
    }

    /**
     * Notify challenge received
     */
    async notifyChallengeReceived(
        playerId: string,
        challengerId: string,
        challengeType: string,
    ): Promise<void> {
        const challenger = await this.playerRepo.findOne({
            where: { id: challengerId }
        });

        await this.sendNotification(
            playerId,
            NotificationType.CHALLENGE_RECEIVED,
            'New Challenge!',
            `${challenger?.username || 'A player'} challenged you to a ${challengeType}!`,
            { challengerId, challengeType },
            NotificationPriority.HIGH,
        );
    }

    /**
     * Notify level up
     */
    async notifyLevelUp(playerId: string, newLevel: number): Promise<void> {
        await this.sendNotification(
            playerId,
            NotificationType.LEVEL_UP,
            'Level Up!',
            `Congratulations! You reached level ${newLevel}!`,
            { newLevel },
            NotificationPriority.MEDIUM,
        );
    }

    /**
     * Notify nearby player
     */
    async notifyNearbyPlayer(
        playerId: string,
        nearbyPlayerId: string,
        distance: number,
    ): Promise<void> {
        const nearbyPlayer = await this.playerRepo.findOne({
            where: { id: nearbyPlayerId }
        });

        await this.sendNotification(
            playerId,
            NotificationType.NEARBY_PLAYER,
            'Player Nearby!',
            `${nearbyPlayer?.username || 'A player'} is ${Math.round(distance)}m away!`,
            { nearbyPlayerId, distance },
            NotificationPriority.LOW,
        );
    }

    /**
     * Clean up expired notifications
     */
    async cleanupExpiredNotifications(): Promise<void> {
        const now = new Date();
        let totalCleaned = 0;

        for (const [playerId, notifications] of this.notifications.entries()) {
            const validNotifications = notifications.filter(
                n => !n.expiresAt || n.expiresAt > now,
            );

            const cleaned = notifications.length - validNotifications.length;
            totalCleaned += cleaned;

            this.notifications.set(playerId, validNotifications);
        }

        if (totalCleaned > 0) {
            this.logger.log(`Cleaned up ${totalCleaned} expired notifications`);
        }
    }
}
