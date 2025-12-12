import {
    Entity,
    Column,
    PrimaryColumn,
    ManyToOne,
    JoinColumn,
    Index,
    CreateDateColumn,
    UpdateDateColumn,
} from 'typeorm';
import { Player } from './player.entity';

export enum CellStatus {
    ACTIVE = 'active',
    VULNERABLE = 'vulnerable',
    LOST = 'lost',
}

@Entity('cells')
@Index(['ownerId', 'status'])
@Index(['country', 'state', 'city'])
@Index(['lastWalk'], { where: "status = 'active'" })
export class Cell {
    @PrimaryColumn({ name: 'h3_index', length: 15 })
    h3Index: string;

    @Column({ name: 'owner_id', type: 'uuid', nullable: true })
    ownerId: string;

    @ManyToOne(() => Player, { nullable: true })
    @JoinColumn({ name: 'owner_id' })
    owner: Player;

    @Column({ name: 'owner_since', type: 'timestamp' })
    ownerSince: Date;

    @Column({ name: 'last_walk', type: 'timestamp' })
    lastWalk: Date;

    @Column({
        type: 'varchar',
        length: 20,
        default: CellStatus.ACTIVE,
    })
    status: CellStatus;

    @Column({ name: 'area_m2', type: 'float' })
    areaM2: number;

    @Column({ length: 100, nullable: true })
    city: string;

    @Column({ length: 100, nullable: true })
    state: string;

    @Column({ length: 100, nullable: true })
    country: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
