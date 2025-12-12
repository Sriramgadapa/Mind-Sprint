import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Quest, PlayerQuest } from '../entities/quest.entity';
import { NotificationService } from './notification.service';

@Injectable()
export class QuestService {
    private readonly logger = new Logger(QuestService.name);

    constructor(
        @InjectRepository(Quest)
        private questRepo: Repository<Quest>,
        @InjectRepository(PlayerQuest)
        private playerQuestRepo: Repository<PlayerQuest>,
        private notificationService: NotificationService,
    ) { }

    async generateDailyQuests() {
        const dailyQuests = [
            {
                type: 'daily',
                name: 'Daily Walker',
                description: 'Walk 5,000 steps',
                objectiveType: 'walk_distance',
                targetValue: 5000,
                reward: { xp: 200, coins: 50 },
                expiresAt: this.getEndOfDay(),
            },
            {
                type: 'daily',
                name: 'Territory Expansion',
                description: 'Claim 10 new cells',
                objectiveType: 'claim_cells',
                targetValue: 10,
                reward: { xp: 300, coins: 75 },
                expiresAt: this.getEndOfDay(),
            },
            {
                type: 'daily',
                name: 'Social Butterfly',
                description: 'Add 1 new friend',
                objectiveType: 'add_friends',
                targetValue: 1,
                reward: { xp: 150, coins: 30 },
                expiresAt: this.getEndOfDay(),
            },
        ];

        for (const questData of dailyQuests) {
            const quest = this.questRepo.create(questData);
            await this.questRepo.save(quest);
        }

        this.logger.log('Daily quests generated');
    }

    async generateWeeklyQuests() {
        const weeklyQuests = [
            {
                type: 'weekly',
                name: 'Week Warrior',
                description: 'Walk 50,000 steps this week',
                objectiveType: 'walk_distance',
                targetValue: 50000,
                reward: { xp: 1000, coins: 250 },
                expiresAt: this.getEndOfWeek(),
            },
            {
                type: 'weekly',
                name: 'Empire Builder',
                description: 'Own 100 cells simultaneously',
                objectiveType: 'claim_cells',
                targetValue: 100,
                reward: { xp: 1500, coins: 400 },
                expiresAt: this.getEndOfWeek(),
            },
        ];

        for (const questData of weeklyQuests) {
            const quest = this.questRepo.create(questData);
            await this.questRepo.save(quest);
        }

        this.logger.log('Weekly quests generated');
    }

    async assignQuestToPlayer(questId: string, playerId: string) {
        const quest = await this.questRepo.findOne({ where: { id: questId } });
        if (!quest) throw new Error('Quest not found');

        const existing = await this.playerQuestRepo.findOne({
            where: { questId, playerId },
        });

        if (existing) return existing;

        const playerQuest = this.playerQuestRepo.create({
            questId,
            playerId,
            progress: 0,
            status: 'active',
        });

        return await this.playerQuestRepo.save(playerQuest);
    }

    async updateQuestProgress(questId: string, playerId: string, progress: number) {
        const playerQuest = await this.playerQuestRepo.findOne({
            where: { questId, playerId },
            relations: ['quest'],
        });

        if (!playerQuest) throw new Error('Quest not assigned');

        playerQuest.progress = progress;

        if (progress >= playerQuest.quest.targetValue) {
            playerQuest.status = 'completed';
            playerQuest.completedAt = new Date();

            await this.notificationService.sendNotification(
                playerId,
                'quest_completed' as any,
                'Quest Completed!',
                `You completed: ${playerQuest.quest.name}`,
                { questId, reward: playerQuest.quest.reward },
            );
        }

        await this.playerQuestRepo.save(playerQuest);
        return playerQuest;
    }

    async getPlayerQuests(playerId: string, status?: string) {
        const where: any = { playerId };
        if (status) where.status = status;

        return await this.playerQuestRepo.find({
            where,
            relations: ['quest'],
            order: { createdAt: 'DESC' },
        });
    }

    async getActiveQuests() {
        return await this.questRepo.find({
            where: { expiresAt: new Date() },
            order: { createdAt: 'DESC' },
        });
    }

    async claimReward(questId: string, playerId: string) {
        const playerQuest = await this.playerQuestRepo.findOne({
            where: { questId, playerId, status: 'completed' },
            relations: ['quest'],
        });

        if (!playerQuest) throw new Error('Quest not completed');

        playerQuest.status = 'claimed';
        await this.playerQuestRepo.save(playerQuest);

        return playerQuest.quest.reward;
    }

    private getEndOfDay(): Date {
        const date = new Date();
        date.setHours(23, 59, 59, 999);
        return date;
    }

    private getEndOfWeek(): Date {
        const date = new Date();
        const day = date.getDay();
        const diff = 7 - day;
        date.setDate(date.getDate() + diff);
        date.setHours(23, 59, 59, 999);
        return date;
    }
}
