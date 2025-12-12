import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum QuestType {
    DAILY = 'daily',
    WEEKLY = 'weekly',
    SPECIAL = 'special',
}

export enum QuestObjective {
    CLAIM_CELLS = 'claim_cells',
    CAPTURE_CELLS = 'capture_cells',
    DEFEND_CELLS = 'defend_cells',
    WALK_DISTANCE = 'walk_distance',
    WIN_CHALLENGES = 'win_challenges',
    ADD_FRIENDS = 'add_friends',
    VISIT_CITIES = 'visit_cities',
}

@Entity('quests')
export class Quest {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    name: string;

    @Column()
    description: string;

    @Column({
        type: 'enum',
        enum: QuestType,
    })
    type: QuestType;

    @Column({
        type: 'enum',
        enum: QuestObjective,
    })
    objective: QuestObjective;

    @Column({ type: 'int' })
    target: number;

    @Column({ type: 'int', name: 'reward_xp' })
    rewardXP: number;

    @Column({ type: 'int', nullable: true, name: 'reward_coins' })
    rewardCoins: number;

    @Column({ type: 'jsonb', nullable: true, name: 'reward_items' })
    rewardItems: string[];

    @Column()
    icon: string;

    @Column({ default: true })
    active: boolean;

    @Column({ nullable: true, name: 'expires_at' })
    expiresAt: Date;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}

@Entity('player_quests')
export class PlayerQuest {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'player_id' })
    playerId: string;

    @Column({ name: 'quest_id' })
    questId: string;

    @Column({ type: 'int', default: 0 })
    progress: number;

    @Column({ default: false })
    completed: boolean;

    @Column({ default: false, name: 'reward_claimed' })
    rewardClaimed: boolean;

    @Column({ nullable: true, name: 'completed_at' })
    completedAt: Date;

    @CreateDateColumn({ name: 'started_at' })
    startedAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
