import { Controller, Get, Post, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { FriendService } from '../services/friend.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Public } from '../auth/jwt-auth.guard';

@Controller('friends')
@UseGuards(JwtAuthGuard)
export class FriendController {
    constructor(private friendService: FriendService) { }

    @Post('request')
    async sendFriendRequest(
        @Body() body: { requesterId: string; addresseeId: string },
    ) {
        return await this.friendService.sendFriendRequest(
            body.requesterId,
            body.addresseeId,
        );
    }

    @Post('accept/:friendshipId')
    async acceptFriendRequest(@Param('friendshipId') friendshipId: string) {
        return await this.friendService.acceptFriendRequest(friendshipId);
    }

    @Delete('reject/:friendshipId')
    async rejectFriendRequest(@Param('friendshipId') friendshipId: string) {
        await this.friendService.rejectFriendRequest(friendshipId);
        return { message: 'Friend request rejected' };
    }

    @Delete('remove/:playerId/:friendId')
    async removeFriend(
        @Param('playerId') playerId: string,
        @Param('friendId') friendId: string,
    ) {
        await this.friendService.removeFriend(playerId, friendId);
        return { message: 'Friend removed' };
    }

    @Post('block')
    async blockUser(@Body() body: { playerId: string; blockedId: string }) {
        await this.friendService.blockUser(body.playerId, body.blockedId);
        return { message: 'User blocked' };
    }

    @Get(':playerId')
    async getFriends(@Param('playerId') playerId: string) {
        return await this.friendService.getFriends(playerId);
    }

    @Get(':playerId/pending')
    async getPendingRequests(@Param('playerId') playerId: string) {
        return await this.friendService.getPendingRequests(playerId);
    }

    @Get(':playerId/nearby')
    async getNearbyFriends(
        @Param('playerId') playerId: string,
        @Body() body: { lat: number; lng: number; radius?: number },
    ) {
        return await this.friendService.getNearbyFriends(
            playerId,
            body.lat,
            body.lng,
            body.radius,
        );
    }

    @Get(':playerId/leaderboard')
    async getFriendLeaderboard(@Param('playerId') playerId: string) {
        return await this.friendService.getFriendLeaderboard(playerId);
    }

    @Get('search/:query')
    @Public()
    async searchPlayers(@Param('query') query: string) {
        return await this.friendService.searchPlayers(query);
    }
}
