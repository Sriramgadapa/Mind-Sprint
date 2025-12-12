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

export enum ChangeType {
    CAPTURED = 'captured',
    RECLAIMED = 'reclaimed',
    LOST = 'lost',
    EXPIRED = 'expired',
}

@Entity('territory_history')
@Index(['h3Index', 'changedAt'])
@Index(['newOwnerId', 'changedAt'])
export class TerritoryHistory {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'h3_index', length: 15 })
    h3Index: string;

    @Column({ name: 'previous_owner_id', type: 'uuid', nullable: true })
    previousOwnerId: string;

    @ManyToOne(() => Player, { nullable: true })
    @JoinColumn({ name: 'previous_owner_id' })
    previousOwner: Player;

    @Column({ name: 'new_owner_id', type: 'uuid', nullable: true })
    newOwnerId: string;

    @ManyToOne(() => Player, { nullable: true })
    @JoinColumn({ name: 'new_owner_id' })
    newOwner: Player;

    @CreateDateColumn({ name: 'changed_at' })
    changedAt: Date;

    @Column({
        name: 'change_type',
        type: 'varchar',
        length: 20,
    })
    changeType: ChangeType;

    @Column({ name: 'overlap_percent', type: 'float', nullable: true })
    overlapPercent: number;
}
