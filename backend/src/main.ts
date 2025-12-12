import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { connectRedis, redisClient } from './config/redis.config';
import { LoggerService } from './services/logger.service';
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

async function bootstrap() {
  // Create logger
  const logger = new LoggerService();

  try {
    // Initialize Redis connection
    await connectRedis();
    logger.log('Redis connected successfully', 'Bootstrap');

    // Create NestJS application
    const app = await NestFactory.create(AppModule, {
      logger: logger,
    });

    // Enable CORS for mobile app
    app.enableCors({
      origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
      credentials: true,
    });

    // Global validation pipe (already configured in app.module, but keeping for compatibility)
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );

    // API prefix
    app.setGlobalPrefix('api/v1');
    // #region agent log
    log({location:'main.ts:37',message:'Global prefix set',data:{prefix:'api/v1'},sessionId:'debug-session',runId:'run1',hypothesisId:'B'});
    // #endregion

    // Graceful shutdown
    app.enableShutdownHooks();

    const port = process.env.PORT || 3000;
    // #region agent log
    log({location:'main.ts:43',message:'Starting server',data:{port,hasRedis:!!redisClient},sessionId:'debug-session',runId:'run1',hypothesisId:'C'});
    // #endregion
    await app.listen(port);

    // #region agent log
    log({location:'main.ts:46',message:'Server started successfully',data:{port},sessionId:'debug-session',runId:'run1',hypothesisId:'C'});
    // #endregion
    logger.log(`🚀 Mind Sprint Backend running on port ${port}`, 'Bootstrap');
    logger.log(`📍 GPS Territory Conquest Game - Server Ready`, 'Bootstrap');
    logger.log(`🔒 JWT Authentication Enabled`, 'Bootstrap');
    logger.log(`⚡ Redis Caching Active`, 'Bootstrap');
    logger.log(`🛡️ Rate Limiting Enabled`, 'Bootstrap');

    // Handle graceful shutdown
    process.on('SIGTERM', async () => {
      logger.log('SIGTERM received, closing application gracefully...', 'Bootstrap');
      await redisClient.quit();
      await app.close();
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      logger.log('SIGINT received, closing application gracefully...', 'Bootstrap');
      await redisClient.quit();
      await app.close();
      process.exit(0);
    });

  } catch (error) {
    logger.error('Failed to start application', error instanceof Error ? error.stack : undefined, 'Bootstrap');
    process.exit(1);
  }
}

bootstrap();
