import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity('fitness_metrics')
@Index(['playerId', 'date'])
export class FitnessMetrics {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'player_id' })
    @Index()
    playerId: string;

    @Column({ type: 'date' })
    @Index()
    date: Date;

    @Column({ type: 'int', default: 0 })
    steps: number;

    @Column({ type: 'float', default: 0 })
    distance: number; // meters

    @Column({ type: 'int', default: 0 })
    calories: number;

    @Column({ type: 'int', default: 0, name: 'active_minutes' })
    activeMinutes: number;

    @Column({ type: 'int', nullable: true, name: 'heart_rate_avg' })
    heartRateAvg?: number;

    @Column({ type: 'float', nullable: true, name: 'pace_avg' })
    paceAvg?: number; // min/km

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;
}

@Entity('fitness_goals')
export class FitnessGoals {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'player_id', unique: true })
    @Index()
    playerId: string;

    @Column({ type: 'int', default: 10000, name: 'daily_steps' })
    dailySteps: number;

    @Column({ type: 'float', default: 30, name: 'weekly_distance' })
    weeklyDistance: number; // km

    @Column({ type: 'int', default: 3500, name: 'weekly_calories' })
    weeklyCalories: number;

    @Column({ type: 'int', default: 30, name: 'active_minutes_per_day' })
    activeMinutesPerDay: number;

    @Column({ type: 'int', default: 70, nullable: true })
    weight: number; // kg, for calorie calculation

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @Column({ type: 'timestamp', name: 'updated_at', default: () => 'CURRENT_TIMESTAMP' })
    updatedAt: Date;
}

@Entity('workout_sessions')
@Index(['playerId', 'startTime'])
export class WorkoutSession {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'player_id' })
    @Index()
    playerId: string;

    @Column({ type: 'timestamp', name: 'start_time' })
    startTime: Date;

    @Column({ type: 'timestamp', name: 'end_time', nullable: true })
    endTime: Date;

    @Column({ type: 'int', default: 0 })
    steps: number;

    @Column({ type: 'float', default: 0 })
    distance: number; // meters

    @Column({ type: 'int', default: 0 })
    calories: number;

    @Column({ type: 'jsonb', nullable: true })
    route: { lat: number; lng: number; timestamp: Date }[];

    @Column({ type: 'int', default: 0, name: 'cells_claimed' })
    cellsClaimed: number;

    @Column({ type: 'float', nullable: true, name: 'avg_pace' })
    avgPace: number; // min/km

    @Column({ type: 'int', nullable: true, name: 'avg_heart_rate' })
    avgHeartRate?: number;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;
}

@Entity('fitness_achievements')
export class FitnessAchievement {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'player_id' })
    @Index()
    playerId: string;

    @Column()
    type: string; // 'steps', 'distance', 'calories', 'streak'

    @Column()
    milestone: number;

    @Column({ type: 'timestamp', name: 'achieved_at' })
    achievedAt: Date;

    @Column({ type: 'int', default: 0, name: 'reward_xp' })
    rewardXP: number;
}
