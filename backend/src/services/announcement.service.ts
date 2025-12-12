import { Injectable } from '@nestjs/common';
import { EventsGateway } from '../gateways/events.gateway';

export enum AnnouncementType {
    ACHIEVEMENT = 'achievement',
    MILESTONE = 'milestone',
    CONQUEST = 'conquest',
    RANK_CHANGE = 'rank_change',
    CHALLENGE_WIN = 'challenge_win',
}

export enum AnnouncementScope {
    GLOBAL = 'global',
    COUNTRY = 'country',
    STATE = 'state',
    CITY = 'city',
    NEIGHBORHOOD = 'neighborhood',
}

interface Announcement {
    id: string;
    type: AnnouncementType;
    scope: AnnouncementScope;
    region: string;
    playerId: string;
    playerName: string;
    message: string;
    icon: string;
    timestamp: Date;
    priority: number;
}

@Injectable()
export class AnnouncementService {
    private announcements: Announcement[] = [];

    constructor(private eventsGateway: EventsGateway) { }

    /**
     * Broadcast achievement announcement to region
     */
    async announceAchievement(
        playerId: string,
        playerName: string,
        achievementName: string,
        achievementIcon: string,
        city: string,
        state: string,
        country: string,
    ): Promise<void> {
        const announcement: Announcement = {
            id: `announce_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type: AnnouncementType.ACHIEVEMENT,
            scope: AnnouncementScope.CITY,
            region: city,
            playerId,
            playerName,
            message: `${playerName} unlocked ${achievementIcon} ${achievementName}!`,
            icon: achievementIcon,
            timestamp: new Date(),
            priority: 2,
        };

        await this.broadcastAnnouncement(announcement);
    }

    /**
     * Announce major milestone (e.g., 1000 cells)
     */
    async announceMilestone(
        playerId: string,
        playerName: string,
        milestone: string,
        city: string,
        scope: AnnouncementScope = AnnouncementScope.CITY,
    ): Promise<void> {
        const announcement: Announcement = {
            id: `milestone_${Date.now()}`,
            type: AnnouncementType.MILESTONE,
            scope,
            region: city,
            playerId,
            playerName,
            message: `🎉 ${playerName} reached ${milestone}!`,
            icon: '🎉',
            timestamp: new Date(),
            priority: 3,
        };

        await this.broadcastAnnouncement(announcement);
    }

    /**
     * Announce territory conquest
     */
    async announceConquest(
        conquerer: string,
        defeated: string,
        cellCount: number,
        city: string,
    ): Promise<void> {
        const announcement: Announcement = {
            id: `conquest_${Date.now()}`,
            type: AnnouncementType.CONQUEST,
            scope: AnnouncementScope.CITY,
            region: city,
            playerId: conquerer,
            playerName: conquerer,
            message: `⚔️ ${conquerer} conquered ${cellCount} cells from ${defeated}!`,
            icon: '⚔️',
            timestamp: new Date(),
            priority: 2,
        };

        await this.broadcastAnnouncement(announcement);
    }

    /**
     * Announce leaderboard rank change
     */
    async announceRankChange(
        playerId: string,
        playerName: string,
        newRank: number,
        oldRank: number,
        scope: AnnouncementScope,
        region: string,
    ): Promise<void> {
        // Only announce significant rank changes
        if (newRank > 10 && oldRank > 10) return;

        let message = '';
        let icon = '📈';

        if (newRank === 1) {
            message = `👑 ${playerName} is now #1 in ${region}!`;
            icon = '👑';
        } else if (newRank <= 3) {
            message = `🏆 ${playerName} climbed to #${newRank} in ${region}!`;
            icon = '🏆';
        } else if (newRank <= 10) {
            message = `📈 ${playerName} entered top 10 at #${newRank} in ${region}!`;
        }

        if (message) {
            const announcement: Announcement = {
                id: `rank_${Date.now()}`,
                type: AnnouncementType.RANK_CHANGE,
                scope,
                region,
                playerId,
                playerName,
                message,
                icon,
                timestamp: new Date(),
                priority: newRank === 1 ? 5 : newRank <= 3 ? 4 : 3,
            };

            await this.broadcastAnnouncement(announcement);
        }
    }

    /**
     * Announce challenge victory
     */
    async announceChallengeWin(
        winner: string,
        loser: string,
        challengeType: string,
        city: string,
    ): Promise<void> {
        const announcement: Announcement = {
            id: `challenge_${Date.now()}`,
            type: AnnouncementType.CHALLENGE_WIN,
            scope: AnnouncementScope.CITY,
            region: city,
            playerId: winner,
            playerName: winner,
            message: `⚡ ${winner} defeated ${loser} in ${challengeType}!`,
            icon: '⚡',
            timestamp: new Date(),
            priority: 2,
        };

        await this.broadcastAnnouncement(announcement);
    }

    /**
     * Broadcast announcement via WebSocket
     */
    private async broadcastAnnouncement(announcement: Announcement): Promise<void> {
        // Store announcement
        this.announcements.unshift(announcement);

        // Keep only last 100 announcements
        if (this.announcements.length > 100) {
            this.announcements = this.announcements.slice(0, 100);
        }

        // Broadcast to all connected clients in the region
        this.eventsGateway.server.emit('announcement:new', announcement);

        // Also emit to specific region room if exists
        const roomName = `region_${announcement.scope}_${announcement.region}`;
        this.eventsGateway.server.to(roomName).emit('announcement:regional', announcement);
    }

    /**
     * Get recent announcements for a region
     */
    getRecentAnnouncements(
        scope: AnnouncementScope,
        region: string,
        limit: number = 20,
    ): Announcement[] {
        return this.announcements
            .filter(a => a.scope === scope && a.region === region)
            .slice(0, limit);
    }

    /**
     * Get global announcements (high priority only)
     */
    getGlobalAnnouncements(limit: number = 10): Announcement[] {
        return this.announcements
            .filter(a => a.priority >= 4)
            .slice(0, limit);
    }

    /**
     * Create custom announcement (admin/event)
     */
    async createCustomAnnouncement(
        message: string,
        icon: string,
        scope: AnnouncementScope,
        region: string,
        priority: number = 3,
    ): Promise<void> {
        const announcement: Announcement = {
            id: `custom_${Date.now()}`,
            type: AnnouncementType.MILESTONE,
            scope,
            region,
            playerId: 'system',
            playerName: 'Mind Sprint',
            message,
            icon,
            timestamp: new Date(),
            priority,
        };

        await this.broadcastAnnouncement(announcement);
    }

    /**
     * Generate announcement feed for player
     */
    async getPlayerFeed(
        playerId: string,
        city: string,
        state: string,
        country: string,
    ): Promise<Announcement[]> {
        const feed: Announcement[] = [];

        // Get announcements from different scopes
        feed.push(...this.getRecentAnnouncements(AnnouncementScope.CITY, city, 10));
        feed.push(...this.getRecentAnnouncements(AnnouncementScope.STATE, state, 5));
        feed.push(...this.getRecentAnnouncements(AnnouncementScope.COUNTRY, country, 3));
        feed.push(...this.getGlobalAnnouncements(5));

        // Sort by priority and timestamp
        return feed
            .sort((a, b) => {
                if (a.priority !== b.priority) {
                    return b.priority - a.priority;
                }
                return b.timestamp.getTime() - a.timestamp.getTime();
            })
            .slice(0, 20);
    }
}
