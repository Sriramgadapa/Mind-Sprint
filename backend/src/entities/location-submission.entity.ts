import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    Index,
    CreateDateColumn,
} from 'typeorm';
import { Player } from './player.entity';

@Entity('location_submissions')
@Index(['playerId', 'submittedAt'])
@Index(['processed'], { where: 'processed = false' })
export class LocationSubmission {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'player_id', type: 'uuid' })
    playerId: string;

    @ManyToOne(() => Player)
    @JoinColumn({ name: 'player_id' })
    player: Player;

    @CreateDateColumn({ name: 'submitted_at' })
    submittedAt: Date;

    @Column({ name: 'device_id', length: 255 })
    deviceId: string;

    @Column({ type: 'jsonb' })
    points: LocationPoint[];

    @Column({ length: 255, nullable: true })
    signature: string;

    @Column({ type: 'boolean', default: false })
    processed: boolean;

    @Column({ name: 'suspicious_flags', type: 'jsonb', nullable: true })
    suspiciousFlags: SuspiciousFlags;
}

export interface LocationPoint {
    lat: number;
    lon: number;
    timestamp: string; // ISO8601
    accuracy: number;
    speed?: number;
    heading?: number;
    steps?: number;
    altitude?: number;
}

export interface SuspiciousFlags {
    speedViolation?: boolean;
    teleportDetected?: boolean;
    lowStepCount?: boolean;
    mockLocationEnabled?: boolean;
    identicalCoordinates?: boolean;
    timeSkew?: boolean;
}
