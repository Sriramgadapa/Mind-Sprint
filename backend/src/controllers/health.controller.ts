import { Controller, Get } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Player } from '../entities/player.entity';
import { redisClient } from '../config/redis.config';
import { Public } from '../auth/jwt-auth.guard';
import { appendFileSync, mkdirSync } from 'fs';
import { join, resolve } from 'path';

const LOG_PATH = join(process.cwd().replace(/[/\\]backend.*$/, '').replace(/[/\\]dist.*$/, ''), '.cursor', 'debug.log');
const log = (data: any) => {
    const logData = {...data, timestamp: Date.now(), cwd: process.cwd()};
    console.log('[DEBUG]', JSON.stringify(logData));
    try {
        const logDir = join(process.cwd().replace(/[/\\]backend.*$/, '').replace(/[/\\]dist.*$/, ''), '.cursor');
        mkdirSync(logDir, { recursive: true });
        appendFileSync(LOG_PATH, JSON.stringify(logData)+'\n');
    } catch(e) {
        console.error('[DEBUG LOG ERROR]', e, 'LOG_PATH:', LOG_PATH);
    }
};

@Controller('health')
export class HealthController {
    constructor(
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
        private dataSource: DataSource,
    ) { }

    @Get()
    @Public()
    async healthCheck() {
        // #region agent log
        log({location:'health.controller.ts:16',message:'Health check endpoint called',data:{timestamp:new Date().toISOString()},sessionId:'debug-session',runId:'run1',hypothesisId:'C'});
        // #endregion
        // #region agent log
        log({location:'health.controller.ts:22',message:'Checking database connection',data:{},sessionId:'debug-session',runId:'run1',hypothesisId:'C'});
        // #endregion
        const dbCheck = await this.checkDatabase();
        // #region agent log
        log({location:'health.controller.ts:25',message:'Checking redis connection',data:{dbStatus:dbCheck.status},sessionId:'debug-session',runId:'run1',hypothesisId:'C'});
        // #endregion
        const redisCheck = await this.checkRedis();
        const checks = {
            status: 'ok',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            checks: {
                database: dbCheck,
                redis: redisCheck,
                memory: this.checkMemory(),
            },
        };

        // Overall status
        const allHealthy = Object.values(checks.checks).every(
            (check: any) => check.status === 'ok',
        );
        checks.status = allHealthy ? 'ok' : 'degraded';
        // #region agent log
        log({location:'health.controller.ts:34',message:'Health check completed',data:{overallStatus:checks.status,dbStatus:dbCheck.status,redisStatus:redisCheck.status,allHealthy},sessionId:'debug-session',runId:'run1',hypothesisId:'C'});
        // #endregion

        return checks;
    }

    private async checkDatabase(): Promise<any> {
        try {
            await this.dataSource.query('SELECT 1');
            return {
                status: 'ok',
                message: 'Database connection healthy',
            };
        } catch (error) {
            return {
                status: 'error',
                message: 'Database connection failed',
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    }

    private async checkRedis(): Promise<any> {
        try {
            await redisClient.ping();
            return {
                status: 'ok',
                message: 'Redis connection healthy',
            };
        } catch (error) {
            return {
                status: 'error',
                message: 'Redis connection failed',
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    }

    private checkMemory(): any {
        const used = process.memoryUsage();
        const memoryMB = {
            rss: Math.round(used.rss / 1024 / 1024),
            heapTotal: Math.round(used.heapTotal / 1024 / 1024),
            heapUsed: Math.round(used.heapUsed / 1024 / 1024),
            external: Math.round(used.external / 1024 / 1024),
        };

        // Warning if heap usage > 80%
        const heapUsagePercent = (memoryMB.heapUsed / memoryMB.heapTotal) * 100;
        const status = heapUsagePercent > 80 ? 'warning' : 'ok';

        return {
            status,
            message: `Memory usage: ${memoryMB.heapUsed}MB / ${memoryMB.heapTotal}MB (${heapUsagePercent.toFixed(1)}%)`,
            details: memoryMB,
        };
    }

    @Get('ready')
    @Public()
    async readinessCheck() {
        // Readiness check - can the app serve traffic?
        const dbCheck = await this.checkDatabase();
        const redisCheck = await this.checkRedis();

        const ready = dbCheck.status === 'ok' && redisCheck.status === 'ok';

        return {
            ready,
            checks: {
                database: dbCheck,
                redis: redisCheck,
            },
        };
    }

    @Get('live')
    @Public()
    async livenessCheck() {
        // Liveness check - is the app alive?
        // #region agent log
        log({location:'health.controller.ts:131',message:'Liveness check called',data:{},sessionId:'debug-session',runId:'run1',hypothesisId:'C'});
        // #endregion
        return {
            alive: true,
            timestamp: new Date().toISOString(),
        };
    }
}
