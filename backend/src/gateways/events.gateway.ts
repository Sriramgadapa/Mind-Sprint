import {
    WebSocketGateway,
    WebSocketServer,
    SubscribeMessage,
    OnGatewayConnection,
    OnGatewayDisconnect,
    MessageBody,
    ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

interface LocationUpdate {
    lat: number;
    lon: number;
    timestamp: string;
}

interface MapBounds {
    minLat: number;
    minLon: number;
    maxLat: number;
    maxLon: number;
}

@WebSocketGateway({
    cors: {
        origin: '*',
    },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    private logger = new Logger('EventsGateway');
    private userLocations = new Map<string, { lat: number; lon: number; timestamp: Date }>();

    handleConnection(client: Socket) {
        this.logger.log(`Client connected: ${client.id}`);
    }

    handleDisconnect(client: Socket) {
        this.logger.log(`Client disconnected: ${client.id}`);
        this.userLocations.delete(client.id);
    }

    @SubscribeMessage('location:update')
    handleLocationUpdate(
        @MessageBody() data: LocationUpdate,
        @ConnectedSocket() client: Socket,
    ) {
        this.userLocations.set(client.id, {
            lat: data.lat,
            lon: data.lon,
            timestamp: new Date(data.timestamp),
        });

        // Broadcast nearby players
        this.broadcastNearbyPlayers(client.id, data.lat, data.lon);
    }

    @SubscribeMessage('map:subscribe')
    handleMapSubscribe(
        @MessageBody() bounds: MapBounds,
        @ConnectedSocket() client: Socket,
    ) {
        // Join a room for this map area
        const roomName = `map_${Math.floor(bounds.minLat)}_${Math.floor(bounds.minLon)}`;
        client.join(roomName);
        this.logger.log(`Client ${client.id} subscribed to ${roomName}`);
    }

    // Broadcast territory capture event
    broadcastTerritoryCapture(cellId: string, newOwner: string, previousOwner?: string) {
        this.server.emit('territory:captured', {
            cellId,
            newOwner,
            previousOwner,
            timestamp: new Date().toISOString(),
        });
    }

    // Broadcast territory vulnerable event
    broadcastTerritoryVulnerable(cellId: string, ownerId: string, expiresIn: number) {
        this.server.emit('territory:vulnerable', {
            cellId,
            ownerId,
            expiresIn,
            timestamp: new Date().toISOString(),
        });
    }

    // Broadcast leaderboard update
    broadcastLeaderboardUpdate(playerId: string, newRank: number, oldRank: number) {
        this.server.emit('leaderboard:update', {
            playerId,
            newRank,
            oldRank,
            timestamp: new Date().toISOString(),
        });
    }

    // Find and broadcast nearby players
    private broadcastNearbyPlayers(clientId: string, lat: number, lon: number) {
        const nearbyPlayers: any[] = [];
        const maxDistance = 500; // meters

        this.userLocations.forEach((location, id) => {
            if (id === clientId) return;

            const distance = this.calculateDistance(
                lat,
                lon,
                location.lat,
                location.lon,
            );

            if (distance <= maxDistance) {
                nearbyPlayers.push({
                    id,
                    username: `Player_${id.substring(0, 6)}`,
                    distance: Math.round(distance),
                });
            }
        });

        this.server.to(clientId).emit('players:nearby', { players: nearbyPlayers });
    }

    // Haversine distance calculation
    private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
        const R = 6371e3; // Earth radius in meters
        const φ1 = (lat1 * Math.PI) / 180;
        const φ2 = (lat2 * Math.PI) / 180;
        const Δφ = ((lat2 - lat1) * Math.PI) / 180;
        const Δλ = ((lon2 - lon1) * Math.PI) / 180;

        const a =
            Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c;
    }
}
