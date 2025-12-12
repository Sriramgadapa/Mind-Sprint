import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { PowerUpService } from '../services/powerup.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Public } from '../auth/jwt-auth.guard';

@Controller('powerups')
@UseGuards(JwtAuthGuard)
export class PowerUpController {
    constructor(private powerupService: PowerUpService) { }

    @Get()
    @Public()
    async getAvailablePowerUps() {
        return await this.powerupService.getAvailablePowerUps();
    }

    @Post('purchase')
    async purchasePowerUp(
        @Body() body: { playerId: string; powerupId: string },
    ) {
        return await this.powerupService.purchasePowerUp(
            body.playerId,
            body.powerupId,
        );
    }

    @Post('activate')
    async activatePowerUp(
        @Body() body: { playerId: string; playerPowerupId: string },
    ) {
        return await this.powerupService.activatePowerUp(
            body.playerId,
            body.playerPowerupId,
        );
    }

    @Get('player/:playerId')
    async getPlayerPowerUps(@Param('playerId') playerId: string) {
        return await this.powerupService.getPlayerPowerUps(playerId);
    }

    @Get('player/:playerId/active')
    async getActivePowerUps(@Param('playerId') playerId: string) {
        return await this.powerupService.getActivePowerUps(playerId);
    }
}
