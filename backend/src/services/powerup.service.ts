import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PowerUp, PlayerPowerUp, PowerUpType } from '../entities/powerup.entity';
import { Player } from '../entities/player.entity';
import { NotificationService } from './notification.service';
import { NotFoundError, ConflictError } from '../middleware/error-handler.middleware';

@Injectable()
export class PowerUpService {
    private readonly logger = new Logger(PowerUpService.name);

    constructor(
        @InjectRepository(PowerUp)
        private powerupRepo: Repository<PowerUp>,
        @InjectRepository(PlayerPowerUp)
        private playerPowerupRepo: Repository<PlayerPowerUp>,
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
        private notificationService: NotificationService,
    ) {
        this.initializePowerUps();
    }

    /**
     * Initialize default power-ups
     */
    private async initializePowerUps(): Promise<void> {
        const powerups = [
            {
                type: PowerUpType.TERRITORY_SHIELD,
                name: 'Territory Shield',
                description: 'Protect your territories from capture for 24 hours',
                duration: 86400, // 24 hours
                multiplier: 1.0,
                cost: 500,
                icon: '🛡️',
            },
            {
                type: PowerUpType.XP_BOOST,
                name: 'XP Boost',
                description: 'Earn 2x XP for 1 hour',
                duration: 3600, // 1 hour
                multiplier: 2.0,
                cost: 200,
                icon: '⚡',
            },
            {
                type: PowerUpType.SPEED_BOOST,
                name: 'Speed Boost',
                description: 'Move faster for 30 minutes',
                duration: 1800, // 30 minutes
                multiplier: 1.5,
                cost: 150,
                icon: '🚀',
            },
            {
                type: PowerUpType.RADAR,
                name: 'Radar',
                description: 'See all nearby players and territories for 15 minutes',
                duration: 900, // 15 minutes
                multiplier: 1.0,
                cost: 300,
                icon: '📡',
            },
            {
                type: PowerUpType.DOUBLE_CAPTURE,
                name: 'Double Capture',
                description: 'Capture twice as many cells for 1 hour',
                duration: 3600, // 1 hour
                multiplier: 2.0,
                cost: 400,
                icon: '🎯',
            },
            {
                type: PowerUpType.INSTANT_DEFENSE,
                name: 'Instant Defense',
                description: 'Instantly defend all your territories',
                duration: 0, // Instant
                multiplier: 1.0,
                cost: 250,
                icon: '⚔️',
            },
        ];

        for (const powerupData of powerups) {
            const existing = await this.powerupRepo.findOne({
                where: { type: powerupData.type },
            });

            if (!existing) {
                const powerup = this.powerupRepo.create(powerupData);
                await this.powerupRepo.save(powerup);
                this.logger.log(`Initialized power-up: ${powerupData.name}`);
            }
        }
    }

    /**
     * Get all available power-ups
     */
    async getAvailablePowerUps(): Promise<PowerUp[]> {
        return await this.powerupRepo.find({ where: { available: true } });
    }

    /**
     * Purchase power-up
     */
    async purchasePowerUp(playerId: string, powerupId: string): Promise<PlayerPowerUp> {
        const player = await this.playerRepo.findOne({ where: { id: playerId } });
        const powerup = await this.powerupRepo.findOne({ where: { id: powerupId } });

        if (!player || !powerup) {
            throw new NotFoundError('Player or PowerUp');
        }

        // TODO: Check if player has enough currency
        // For now, just grant the power-up

        // Check if player already has this power-up
        let playerPowerup = await this.playerPowerupRepo.findOne({
            where: { playerId, powerupId, active: false },
        });

        if (playerPowerup) {
            // Increment quantity
            playerPowerup.quantity += 1;
        } else {
            // Create new
            playerPowerup = this.playerPowerupRepo.create({
                playerId,
                powerupId,
                type: powerup.type,
                quantity: 1,
                active: false,
            });
        }

        const saved = await this.playerPowerupRepo.save(playerPowerup);

        await this.notificationService.sendNotification(
            playerId,
            'daily_reward' as any,
            'Power-Up Acquired!',
            `You got a ${powerup.name}!`,
            { powerupId, type: powerup.type },
        );

        this.logger.log(`Player ${playerId} purchased power-up ${powerup.name}`);
        return saved;
    }

    /**
     * Activate power-up
     */
    async activatePowerUp(playerId: string, playerPowerupId: string): Promise<PlayerPowerUp> {
        const playerPowerup = await this.playerPowerupRepo.findOne({
            where: { id: playerPowerupId, playerId },
            relations: ['powerup'],
        });

        if (!playerPowerup) {
            throw new NotFoundError('PlayerPowerUp');
        }

        if (playerPowerup.quantity <= 0) {
            throw new ConflictError('No power-ups available');
        }

        if (playerPowerup.active) {
            throw new ConflictError('Power-up already active');
        }

        // Get power-up details
        const powerup = await this.powerupRepo.findOne({
            where: { id: playerPowerup.powerupId },
        });

        if (!powerup) {
            throw new NotFoundError('PowerUp');
        }

        // Activate
        playerPowerup.active = true;
        playerPowerup.activatedAt = new Date();
        playerPowerup.expiresAt = new Date(Date.now() + powerup.duration * 1000);
        playerPowerup.quantity -= 1;

        const saved = await this.playerPowerupRepo.save(playerPowerup);

        await this.notificationService.sendNotification(
            playerId,
            'daily_reward' as any,
            'Power-Up Activated!',
            `${powerup.name} is now active!`,
            { powerupId: powerup.id, type: powerup.type },
        );

        this.logger.log(`Player ${playerId} activated power-up ${powerup.name}`);
        return saved;
    }

    /**
     * Get player's power-ups
     */
    async getPlayerPowerUps(playerId: string): Promise<PlayerPowerUp[]> {
        return await this.playerPowerupRepo.find({
            where: { playerId },
        });
    }

    /**
     * Get active power-ups
     */
    async getActivePowerUps(playerId: string): Promise<PlayerPowerUp[]> {
        const now = new Date();
        return await this.playerPowerupRepo
            .createQueryBuilder('pp')
            .where('pp.player_id = :playerId', { playerId })
            .andWhere('pp.active = true')
            .andWhere('pp.expires_at > :now', { now })
            .getMany();
    }

    /**
     * Check if player has active power-up of type
     */
    async hasActivePowerUp(playerId: string, type: PowerUpType): Promise<boolean> {
        const now = new Date();
        const count = await this.playerPowerupRepo.count({
            where: {
                playerId,
                type,
                active: true,
            },
        });

        return count > 0;
    }

    /**
     * Deactivate expired power-ups
     */
    async deactivateExpiredPowerUps(): Promise<void> {
        const now = new Date();
        const expired = await this.playerPowerupRepo
            .createQueryBuilder('pp')
            .where('pp.active = true')
            .andWhere('pp.expires_at <= :now', { now })
            .getMany();

        for (const powerup of expired) {
            powerup.active = false;
            await this.playerPowerupRepo.save(powerup);

            await this.notificationService.sendNotification(
                powerup.playerId,
                'daily_reward' as any,
                'Power-Up Expired',
                'A power-up has expired',
                { type: powerup.type },
            );
        }

        if (expired.length > 0) {
            this.logger.log(`Deactivated ${expired.length} expired power-ups`);
        }
    }
}
