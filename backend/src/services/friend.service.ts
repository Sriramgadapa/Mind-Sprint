import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Friendship, FriendshipStatus } from '../entities/friendship.entity';
import { Player } from '../entities/player.entity';
import { Cell } from '../entities/cell.entity';
import { NotificationService } from './notification.service';
import { ConflictError, NotFoundError } from '../middleware/error-handler.middleware';

interface FriendProfile {
    id: string;
    username: string;
    displayName: string;
    level: number;
    totalCells: number;
    totalArea: number;
    isOnline: boolean;
    distance?: number;
}

@Injectable()
export class FriendService {
    private readonly logger = new Logger(FriendService.name);

    constructor(
        @InjectRepository(Friendship)
        private friendshipRepo: Repository<Friendship>,
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
        @InjectRepository(Cell)
        private cellRepo: Repository<Cell>,
        private notificationService: NotificationService,
    ) { }

    /**
     * Send friend request
     */
    async sendFriendRequest(requesterId: string, addresseeId: string): Promise<Friendship> {
        if (requesterId === addresseeId) {
            throw new ConflictError('Cannot send friend request to yourself');
        }

        // Check if friendship already exists
        const existing = await this.friendshipRepo.findOne({
            where: [
                { requesterId, addresseeId },
                { requesterId: addresseeId, addresseeId: requesterId },
            ],
        });

        if (existing) {
            if (existing.status === FriendshipStatus.BLOCKED) {
                throw new ConflictError('Cannot send friend request to blocked user');
            }
            throw new ConflictError('Friend request already exists');
        }

        // Create friendship
        const friendship = this.friendshipRepo.create({
            requesterId,
            addresseeId,
            status: FriendshipStatus.PENDING,
        });

        const saved = await this.friendshipRepo.save(friendship);

        // Send notification
        await this.notificationService.sendNotification(
            addresseeId,
            'friend_request' as any,
            'New Friend Request',
            'You have a new friend request!',
            { requesterId },
        );

        this.logger.log(`Friend request sent from ${requesterId} to ${addresseeId}`);
        return saved;
    }

    /**
     * Accept friend request
     */
    async acceptFriendRequest(friendshipId: string): Promise<Friendship> {
        const friendship = await this.friendshipRepo.findOne({
            where: { id: friendshipId },
        });

        if (!friendship) {
            throw new NotFoundError('Friend request');
        }

        if (friendship.status !== FriendshipStatus.PENDING) {
            throw new ConflictError('Friend request is not pending');
        }

        friendship.status = FriendshipStatus.ACCEPTED;
        const saved = await this.friendshipRepo.save(friendship);

        // Notify requester
        await this.notificationService.sendNotification(
            friendship.requesterId,
            'friend_request' as any,
            'Friend Request Accepted',
            'Your friend request was accepted!',
            { addresseeId: friendship.addresseeId },
        );

        this.logger.log(`Friend request ${friendshipId} accepted`);
        return saved;
    }

    /**
     * Reject friend request
     */
    async rejectFriendRequest(friendshipId: string): Promise<void> {
        const friendship = await this.friendshipRepo.findOne({
            where: { id: friendshipId },
        });

        if (!friendship) {
            throw new NotFoundError('Friend request');
        }

        await this.friendshipRepo.remove(friendship);
        this.logger.log(`Friend request ${friendshipId} rejected`);
    }

    /**
     * Remove friend
     */
    async removeFriend(playerId: string, friendId: string): Promise<void> {
        const friendship = await this.friendshipRepo.findOne({
            where: [
                { requesterId: playerId, addresseeId: friendId },
                { requesterId: friendId, addresseeId: playerId },
            ],
        });

        if (!friendship) {
            throw new NotFoundError('Friendship');
        }

        await this.friendshipRepo.remove(friendship);
        this.logger.log(`Friendship removed between ${playerId} and ${friendId}`);
    }

    /**
     * Block user
     */
    async blockUser(playerId: string, blockedId: string): Promise<void> {
        // Remove existing friendship if any
        const existing = await this.friendshipRepo.findOne({
            where: [
                { requesterId: playerId, addresseeId: blockedId },
                { requesterId: blockedId, addresseeId: playerId },
            ],
        });

        if (existing) {
            await this.friendshipRepo.remove(existing);
        }

        // Create blocked relationship
        const blocked = this.friendshipRepo.create({
            requesterId: playerId,
            addresseeId: blockedId,
            status: FriendshipStatus.BLOCKED,
        });

        await this.friendshipRepo.save(blocked);
        this.logger.log(`User ${blockedId} blocked by ${playerId}`);
    }

    /**
     * Get friends list
     */
    async getFriends(playerId: string): Promise<FriendProfile[]> {
        const friendships = await this.friendshipRepo.find({
            where: [
                { requesterId: playerId, status: FriendshipStatus.ACCEPTED },
                { addresseeId: playerId, status: FriendshipStatus.ACCEPTED },
            ],
            relations: ['requester', 'addressee'],
        });

        const friendProfiles: FriendProfile[] = [];

        for (const friendship of friendships) {
            const friend = friendship.requesterId === playerId
                ? friendship.addressee
                : friendship.requester;

            const profile = await this.getFriendProfile(friend.id);
            friendProfiles.push(profile);
        }

        return friendProfiles;
    }

    /**
     * Get pending friend requests
     */
    async getPendingRequests(playerId: string): Promise<Friendship[]> {
        return await this.friendshipRepo.find({
            where: { addresseeId: playerId, status: FriendshipStatus.PENDING },
            relations: ['requester'],
        });
    }

    /**
     * Get nearby friends
     */
    async getNearbyFriends(
        playerId: string,
        lat: number,
        lng: number,
        radiusMeters: number = 500,
    ): Promise<FriendProfile[]> {
        const friends = await this.getFriends(playerId);

        // TODO: Filter by actual location (requires player location tracking)
        // For now, return all friends
        return friends;
    }

    /**
     * Get friend profile
     */
    private async getFriendProfile(friendId: string): Promise<FriendProfile> {
        const player = await this.playerRepo.findOne({ where: { id: friendId } });

        if (!player) {
            throw new NotFoundError('Player');
        }

        const cells = await this.cellRepo.count({
            where: { ownerId: friendId, status: 'active' },
        });

        return {
            id: player.id,
            username: player.username,
            displayName: player.displayName || player.username,
            level: Math.floor(player.totalXP / 1000) + 1,
            totalCells: cells,
            totalArea: player.totalAreaM2 || 0,
            isOnline: this.isPlayerOnline(player.lastActive),
        };
    }

    /**
     * Check if player is online (active in last 5 minutes)
     */
    private isPlayerOnline(lastActive: Date): boolean {
        if (!lastActive) return false;
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        return lastActive > fiveMinutesAgo;
    }

    /**
     * Search players by username
     */
    async searchPlayers(query: string, limit: number = 20): Promise<Player[]> {
        return await this.playerRepo
            .createQueryBuilder('player')
            .where('player.username ILIKE :query', { query: `%${query}%` })
            .orWhere('player.display_name ILIKE :query', { query: `%${query}%` })
            .limit(limit)
            .getMany();
    }

    /**
     * Get friend leaderboard
     */
    async getFriendLeaderboard(playerId: string): Promise<FriendProfile[]> {
        const friends = await this.getFriends(playerId);

        // Sort by total area
        return friends.sort((a, b) => b.totalArea - a.totalArea);
    }
}
