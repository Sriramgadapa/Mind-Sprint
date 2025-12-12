import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Team, TeamMember } from '../entities/team.entity';
import { Player } from '../entities/player.entity';
import { NotificationService } from './notification.service';

@Injectable()
export class TeamService {
  private readonly logger = new Logger(TeamService.name);

  constructor(
    @InjectRepository(Team)
    private teamRepo: Repository<Team>,
    @InjectRepository(TeamMember)
    private teamMemberRepo: Repository<TeamMember>,
    @InjectRepository(Player)
    private playerRepo: Repository<Player>,
    private notificationService: NotificationService,
  ) {}

  async createTeam(creatorId: string, name: string, description?: string) {
    const creator = await this.playerRepo.findOne({ where: { id: creatorId } });
    if (!creator) throw new Error('Player not found');

    const team = this.teamRepo.create({
      name,
      description,
      leaderId: creatorId,
      memberCount: 1,
      totalCells: 0,
      totalArea: 0,
    });

    const savedTeam = await this.teamRepo.save(team);

    const member = this.teamMemberRepo.create({
      teamId: savedTeam.id,
      playerId: creatorId,
      role: 'leader',
      contribution: 0,
    });

    await this.teamMemberRepo.save(member);

    this.logger.log(`Team created: ${name} by ${creatorId}`);
    return savedTeam;
  }

  async joinTeam(teamId: string, playerId: string) {
    const team = await this.teamRepo.findOne({ where: { id: teamId } });
    if (!team) throw new Error('Team not found');

    if (team.memberCount >= team.maxMembers) {
      throw new Error('Team is full');
    }

    const existingMember = await this.teamMemberRepo.findOne({
      where: { teamId, playerId },
    });

    if (existingMember) throw new Error('Already a member');

    const member = this.teamMemberRepo.create({
      teamId,
      playerId,
      role: 'member',
      contribution: 0,
    });

    await this.teamMemberRepo.save(member);

    team.memberCount += 1;
    await this.teamRepo.save(team);

    await this.notificationService.sendNotification(
      playerId,
      'team_joined' as any,
      'Welcome to the team!',
      `You joined ${team.name}`,
      { teamId, teamName: team.name },
    );

    this.logger.log(`Player ${playerId} joined team ${teamId}`);
    return member;
  }

  async leaveTeam(teamId: string, playerId: string) {
    const member = await this.teamMemberRepo.findOne({
      where: { teamId, playerId },
    });

    if (!member) throw new Error('Not a team member');

    if (member.role === 'leader') {
      throw new Error('Leader cannot leave. Transfer leadership first');
    }

    await this.teamMemberRepo.remove(member);

    const team = await this.teamRepo.findOne({ where: { id: teamId } });
    if (team) {
      team.memberCount -= 1;
      await this.teamRepo.save(team);
    }

    this.logger.log(`Player ${playerId} left team ${teamId}`);
  }

  async getTeam(teamId: string) {
    const team = await this.teamRepo.findOne({ where: { id: teamId } });
    if (!team) throw new Error('Team not found');

    const members = await this.teamMemberRepo.find({
      where: { teamId },
      relations: ['player'],
    });

    return { ...team, members };
  }

  async getTeamMembers(teamId: string) {
    return await this.teamMemberRepo.find({
      where: { teamId },
      order: { contribution: 'DESC' },
    });
  }

  async updateTeamStats(teamId: string) {
    const members = await this.teamMemberRepo.find({ where: { teamId } });
    
    let totalCells = 0;
    let totalArea = 0;

    for (const member of members) {
      const player = await this.playerRepo.findOne({
        where: { id: member.playerId },
      });
      if (player) {
        totalCells += player.totalCells;
        totalArea += player.totalArea;
      }
    }

    await this.teamRepo.update(teamId, { totalCells, totalArea });
  }

  async getTopTeams(limit: number = 100) {
    return await this.teamRepo.find({
      order: { totalArea: 'DESC' },
      take: limit,
    });
  }

  async transferLeadership(teamId: string, currentLeaderId: string, newLeaderId: string) {
    const team = await this.teamRepo.findOne({ where: { id: teamId } });
    if (!team) throw new Error('Team not found');
    if (team.leaderId !== currentLeaderId) throw new Error('Not the leader');

    const newLeader = await this.teamMemberRepo.findOne({
      where: { teamId, playerId: newLeaderId },
    });

    if (!newLeader) throw new Error('New leader not in team');

    team.leaderId = newLeaderId;
    await this.teamRepo.save(team);

    await this.teamMemberRepo.update(
      { teamId, playerId: currentLeaderId },
      { role: 'member' },
    );

    await this.teamMemberRepo.update(
      { teamId, playerId: newLeaderId },
      { role: 'leader' },
    );

    this.logger.log(`Leadership transferred in team ${teamId}`);
  }
}
