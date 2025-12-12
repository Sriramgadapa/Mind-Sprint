import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Player } from './player.entity';

export enum FriendshipStatus {
    PENDING = 'pending',
    ACCEPTED = 'accepted',
    BLOCKED = 'blocked',
}

@Entity('friendships')
export class Friendship {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'requester_id' })
    requesterId: string;

    @ManyToOne(() => Player)
    @JoinColumn({ name: 'requester_id' })
    requester: Player;

    @Column({ name: 'addressee_id' })
    addresseeId: string;

    @ManyToOne(() => Player)
    @JoinColumn({ name: 'addressee_id' })
    addressee: Player;

    @Column({
        type: 'enum',
        enum: FriendshipStatus,
        default: FriendshipStatus.PENDING,
    })
    status: FriendshipStatus;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
