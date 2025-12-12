import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export enum PowerUpType {
    TERRITORY_SHIELD = 'territory_shield',
    XP_BOOST = 'xp_boost',
    SPEED_BOOST = 'speed_boost',
    RADAR = 'radar',
    DOUBLE_CAPTURE = 'double_capture',
    INSTANT_DEFENSE = 'instant_defense',
}

@Entity('powerups')
export class PowerUp {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({
        type: 'enum',
        enum: PowerUpType,
    })
    type: PowerUpType;

    @Column()
    name: string;

    @Column()
    description: string;

    @Column({ type: 'int' })
    duration: number; // Duration in seconds

    @Column({ type: 'float' })
    multiplier: number; // Effect multiplier (e.g., 2.0 for 2x)

    @Column({ type: 'int', default: 100 })
    cost: number; // Cost in coins or premium currency

    @Column()
    icon: string;

    @Column({ default: true })
    available: boolean;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;
}

@Entity('player_powerups')
export class PlayerPowerUp {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'player_id' })
    playerId: string;

    @Column({ name: 'powerup_id' })
    powerupId: string;

    @Column({
        type: 'enum',
        enum: PowerUpType,
    })
    type: PowerUpType;

    @Column({ default: 1 })
    quantity: number;

    @Column({ nullable: true, name: 'activated_at' })
    activatedAt: Date;

    @Column({ nullable: true, name: 'expires_at' })
    expiresAt: Date;

    @Column({ default: false })
    active: boolean;

    @CreateDateColumn({ name: 'acquired_at' })
    acquiredAt: Date;
}
