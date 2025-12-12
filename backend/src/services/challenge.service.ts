import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

export enum ChallengeType {
    DISTANCE = 'distance',
    CELLS = 'cells',
    CAPTURE = 'capture',
    DEFENSE = 'defense',
}

export enum ChallengeStatus {
    PENDING = 'pending',
    ACCEPTED = 'accepted',
    ACTIVE = 'active',
    COMPLETED = 'completed',
    EXPIRED = 'expired',
}

interface Challenge {
    id: string;
    type: ChallengeType;
    challengerId: string;
    challengedId: string;
    status: ChallengeStatus;
    target: number;
    duration: number; // hours
    createdAt: Date;
    expiresAt: Date;
    winnerId?: string;
    challengerProgress: number;
    challengedProgress: number;
}

@Injectable()
export class ChallengeService {
    private challenges: Map<string, Challenge> = new Map();

    async createChallenge(
        challengerId: string,
        challengedId: string,
        type: ChallengeType,
        target: number,
        duration: number = 24,
    ): Promise<Challenge> {
        const challenge: Challenge = {
            id: `challenge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type,
            challengerId,
            challengedId,
            status: ChallengeStatus.PENDING,
            target,
            duration,
            createdAt: new Date(),
            expiresAt: new Date(Date.now() + duration * 60 * 60 * 1000),
            challengerProgress: 0,
            challengedProgress: 0,
        };

        this.challenges.set(challenge.id, challenge);
        return challenge;
    }

    async acceptChallenge(challengeId: string): Promise<Challenge> {
        const challenge = this.challenges.get(challengeId);
        if (!challenge) {
            throw new Error('Challenge not found');
        }

        challenge.status = ChallengeStatus.ACTIVE;
        this.challenges.set(challengeId, challenge);
        return challenge;
    }

    async updateProgress(
        challengeId: string,
        playerId: string,
        progress: number,
    ): Promise<Challenge> {
        const challenge = this.challenges.get(challengeId);
        if (!challenge) {
            throw new Error('Challenge not found');
        }

        if (playerId === challenge.challengerId) {
            challenge.challengerProgress = progress;
        } else if (playerId === challenge.challengedId) {
            challenge.challengedProgress = progress;
        }

        // Check if challenge is completed
        if (
            challenge.challengerProgress >= challenge.target ||
            challenge.challengedProgress >= challenge.target
        ) {
            challenge.status = ChallengeStatus.COMPLETED;
            challenge.winnerId =
                challenge.challengerProgress >= challenge.target
                    ? challenge.challengerId
                    : challenge.challengedId;
        }

        this.challenges.set(challengeId, challenge);
        return challenge;
    }

    async getPlayerChallenges(playerId: string): Promise<Challenge[]> {
        return Array.from(this.challenges.values()).filter(
            (c) =>
                c.challengerId === playerId ||
                c.challengedId === playerId,
        );
    }

    async expireChallenges(): Promise<void> {
        const now = new Date();
        for (const [id, challenge] of this.challenges.entries()) {
            if (challenge.expiresAt < now && challenge.status === ChallengeStatus.ACTIVE) {
                challenge.status = ChallengeStatus.EXPIRED;
                this.challenges.set(id, challenge);
            }
        }
    }

    // Suggested challenges based on player stats
    async getSuggestedChallenges(playerId: string): Promise<any[]> {
        return [
            {
                type: ChallengeType.DISTANCE,
                name: 'Distance Race',
                description: 'Walk the most distance in 24 hours',
                target: 10000, // 10km
                icon: '🏃',
            },
            {
                type: ChallengeType.CELLS,
                name: 'Territory Rush',
                description: 'Claim the most cells in 12 hours',
                target: 50,
                icon: '🗺️',
            },
            {
                type: ChallengeType.CAPTURE,
                name: 'Conquest Challenge',
                description: 'Capture the most enemy cells in 24 hours',
                target: 20,
                icon: '⚔️',
            },
            {
                type: ChallengeType.DEFENSE,
                name: 'Defense Master',
                description: 'Defend all your territories for 7 days',
                target: 7,
                icon: '🛡️',
            },
        ];
    }
}
