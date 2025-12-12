import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';

@Entity('teams')
export class Team {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ unique: true })
    name: string;

    @Column({ nullable: true })
    description: string;

    @Column({ name: 'leader_id' })
    leaderId: string;

    @Column({ nullable: true })
    tag: string; // Team tag (e.g., "MSPR")

    @Column({ default: 0, name: 'total_members' })
    totalMembers: number;

    @Column({ default: 0, name: 'total_cells' })
    totalCells: number;

    @Column({ type: 'float', default: 0, name: 'total_area_m2' })
    totalAreaM2: number;

    @Column({ default: 0, name: 'total_xp' })
    totalXP: number;

    @Column({ default: 50, name: 'max_members' })
    maxMembers: number;

    @Column({ default: true, name: 'is_recruiting' })
    isRecruiting: boolean;

    @Column({ type: 'jsonb', nullable: true })
    settings: {
        requireApproval: boolean;
        minLevel: number;
        minCells: number;
    };

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}

@Entity('team_members')
export class TeamMember {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'team_id' })
    teamId: string;

    @Column({ name: 'player_id' })
    playerId: string;

    @Column({ default: 'member' })
    role: string; // 'leader', 'officer', 'member'

    @Column({ default: 0, name: 'contribution_cells' })
    contributionCells: number;

    @Column({ type: 'float', default: 0, name: 'contribution_area' })
    contributionArea: number;

    @Column({ default: 0, name: 'contribution_xp' })
    contributionXP: number;

    @CreateDateColumn({ name: 'joined_at' })
    joinedAt: Date;
}
