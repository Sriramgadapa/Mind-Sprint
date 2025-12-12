import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum EventType {
    WEEKEND_TOURNAMENT = 'weekend_tournament',
    SEASONAL_EVENT = 'seasonal_event',
    COMMUNITY_CHALLENGE = 'community_challenge',
    SPECIAL_EVENT = 'special_event',
}

export enum EventStatus {
    UPCOMING = 'upcoming',
    ACTIVE = 'active',
    COMPLETED = 'completed',
    CANCELLED = 'cancelled',
}

@Entity('events')
export class Event {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    name: string;

    @Column({ type: 'text' })
    description: string;

    @Column({
        type: 'enum',
        enum: EventType,
    })
    type: EventType;

    @Column({
        type: 'enum',
        enum: EventStatus,
        default: EventStatus.UPCOMING,
    })
    status: EventStatus;

    @Column({ name: 'start_time' })
    startTime: Date;

    @Column({ name: 'end_time' })
    endTime: Date;

    @Column({ type: 'jsonb' })
    rules: {
        minLevel?: number;
        maxParticipants?: number;
        targetType: 'cells' | 'area' | 'distance' | 'captures';
        targetValue: number;
    };

    @Column({ type: 'jsonb' })
    rewards: {
        first: { xp: number; coins?: number; powerups?: string[] };
        second: { xp: number; coins?: number; powerups?: string[] };
        third: { xp: number; coins?: number; powerups?: string[] };
        participation: { xp: number; coins?: number };
    };

    @Column({ default: 0, name: 'participant_count' })
    participantCount: number;

    @Column()
    icon: string;

    @Column({ nullable: true, name: 'banner_url' })
    bannerUrl: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}

@Entity('event_participants')
export class EventParticipant {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'event_id' })
    eventId: string;

    @Column({ name: 'player_id' })
    playerId: string;

    @Column({ type: 'float', default: 0 })
    progress: number;

    @Column({ default: 1 })
    rank: number;

    @Column({ default: false })
    completed: boolean;

    @Column({ default: false, name: 'reward_claimed' })
    rewardClaimed: boolean;

    @CreateDateColumn({ name: 'joined_at' })
    joinedAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
