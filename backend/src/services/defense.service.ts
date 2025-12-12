import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { TerritoryService } from './territory.service';

@Injectable()
export class DefenseService {
    private readonly logger = new Logger(DefenseService.name);

    constructor(private territoryService: TerritoryService) { }

    /**
     * Run defense check every hour
     * Marks territories as vulnerable (24h) or lost (48h)
     */
    @Cron(CronExpression.EVERY_HOUR)
    async handleDefenseCheck() {
        this.logger.log('🛡️  Running daily defense check...');

        try {
            await this.territoryService.checkDefenseStatus();
            this.logger.log('✅ Defense check completed successfully');
        } catch (error) {
            this.logger.error('❌ Defense check failed:', error);
        }
    }

    /**
     * Manual trigger for testing
     */
    async runDefenseCheckNow(): Promise<void> {
        this.logger.log('🛡️  Manual defense check triggered');
        await this.territoryService.checkDefenseStatus();
    }
}
