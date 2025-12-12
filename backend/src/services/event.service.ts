import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Event, EventParticipant } from '../entities/event.entity';
import { NotificationService } from './notification.service';

@Injectable()
export class EventService {
    private readonly logger = new Logger(EventService.name);

    constructor(
        @InjectRepository(Event)
        private eventRepo: Repository<Event>,
        @InjectRepository(EventParticipant)
        private participantRepo: Repository<EventParticipant>,
        private notificationService: NotificationService,
    ) { }

    async createEvent(data: {
        name: string;
        description: string;
        type: string;
        startTime: Date;
        endTime: Date;
        rules: any;
        rewards: any;
    }) {
        const event = this.eventRepo.create({
            ...data,
            status: 'upcoming',
            participantCount: 0,
        });

        const saved = await this.eventRepo.save(event);
        this.logger.log(`Event created: ${data.name}`);
        return saved;
    }

    async joinEvent(eventId: string, playerId: string) {
        const event = await this.eventRepo.findOne({ where: { id: eventId } });
        if (!event) throw new Error('Event not found');

        if (event.status !== 'active' && event.status !== 'upcoming') {
            throw new Error('Event not available');
        }

        const existing = await this.participantRepo.findOne({
            where: { eventId, playerId },
        });

        if (existing) throw new Error('Already joined');

        const participant = this.participantRepo.create({
            eventId,
            playerId,
            score: 0,
            rank: 0,
        });

        await this.participantRepo.save(participant);

        event.participantCount += 1;
        await this.eventRepo.save(event);

        await this.notificationService.sendNotification(
            playerId,
            'event_joined' as any,
            'Event Joined!',
            `You joined ${event.name}`,
            { eventId, eventName: event.name },
        );

        this.logger.log(`Player ${playerId} joined event ${eventId}`);
        return participant;
    }

    async getActiveEvents() {
        return await this.eventRepo.find({
            where: { status: 'active' },
            order: { startTime: 'ASC' },
        });
    }

    async getUpcomingEvents() {
        return await this.eventRepo.find({
            where: { status: 'upcoming' },
            order: { startTime: 'ASC' },
        });
    }

    async getEventLeaderboard(eventId: string, limit: number = 100) {
        const participants = await this.participantRepo.find({
            where: { eventId },
            order: { score: 'DESC' },
            take: limit,
        });

        participants.forEach((p, index) => {
            p.rank = index + 1;
        });

        await this.participantRepo.save(participants);
        return participants;
    }

    async updateParticipantScore(eventId: string, playerId: string, score: number) {
        await this.participantRepo.update(
            { eventId, playerId },
            { score },
        );
    }

    async endEvent(eventId: string) {
        const event = await this.eventRepo.findOne({ where: { id: eventId } });
        if (!event) throw new Error('Event not found');

        event.status = 'completed';
        await this.eventRepo.save(event);

        const leaderboard = await this.getEventLeaderboard(eventId, 10);

        // Notify top 10
        for (const participant of leaderboard) {
            await this.notificationService.sendNotification(
                participant.playerId,
                'event_completed' as any,
                'Event Completed!',
                `You ranked #${participant.rank} in ${event.name}`,
                { eventId, rank: participant.rank },
            );
        }

        this.logger.log(`Event ended: ${eventId}`);
    }
}
