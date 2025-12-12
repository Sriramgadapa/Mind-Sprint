import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    Index,
} from 'typeorm';

@Entity('players')
@Index(['country', 'state', 'city'])
@Index(['trustScore'])
export class Player {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ unique: true, length: 50 })
    username: string;

    @Column({ unique: true, length: 255 })
    email: string;

    @Column({ name: 'password_hash', length: 255 })
    passwordHash: string;

    @Column({ name: 'display_name', length: 100, nullable: true })
    displayName: string;

    @Column({ name: 'avatar_url', type: 'text', nullable: true })
    avatarUrl: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @Column({ name: 'last_active', type: 'timestamp', nullable: true })
    lastActive: Date;

    @Column({ name: 'trust_score', type: 'int', default: 50 })
    trustScore: number;

    @Column({ length: 100, nullable: true })
    city: string;

    @Column({ length: 100, nullable: true })
    state: string;

    @Column({ length: 100, nullable: true })
    country: string;

    @Column({ name: 'total_area_m2', type: 'bigint', default: 0 })
    totalAreaM2: number;

    @Column({ name: 'total_cells_owned', type: 'int', default: 0 })
    totalCellsOwned: number;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
