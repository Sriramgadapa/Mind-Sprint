import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import * as winston from 'winston';

@Injectable()
export class LoggerService implements NestLoggerService {
    private logger: winston.Logger;

    constructor() {
        this.logger = winston.createLogger({
            level: process.env.LOG_LEVEL || 'info',
            format: winston.format.combine(
                winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
                winston.format.errors({ stack: true }),
                winston.format.splat(),
                winston.format.json(),
            ),
            defaultMeta: { service: 'mind-sprint-backend' },
            transports: [
                // Console transport
                new winston.transports.Console({
                    format: winston.format.combine(
                        winston.format.colorize(),
                        winston.format.printf(({ timestamp, level, message, context, ...meta }) => {
                            let msg = `${timestamp} [${level}]`;
                            if (context) msg += ` [${context}]`;
                            msg += `: ${message}`;

                            // Add metadata if present
                            const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
                            return metaStr ? `${msg}\n${metaStr}` : msg;
                        }),
                    ),
                }),
                // File transport for errors
                new winston.transports.File({
                    filename: 'logs/error.log',
                    level: 'error',
                    maxsize: 5242880, // 5MB
                    maxFiles: 5,
                }),
                // File transport for all logs
                new winston.transports.File({
                    filename: 'logs/combined.log',
                    maxsize: 5242880, // 5MB
                    maxFiles: 5,
                }),
            ],
        });

        // Add Sentry transport in production
        if (process.env.NODE_ENV === 'production' && process.env.SENTRY_DSN) {
            // Sentry integration would go here
            // import * as Sentry from '@sentry/node';
            // this.logger.add(new SentryTransport());
        }
    }

    log(message: string, context?: string) {
        this.logger.info(message, { context });
    }

    error(message: string, trace?: string, context?: string) {
        this.logger.error(message, { trace, context });
    }

    warn(message: string, context?: string) {
        this.logger.warn(message, { context });
    }

    debug(message: string, context?: string) {
        this.logger.debug(message, { context });
    }

    verbose(message: string, context?: string) {
        this.logger.verbose(message, { context });
    }

    // Custom methods for structured logging
    logRequest(req: any) {
        this.logger.info('HTTP Request', {
            method: req.method,
            url: req.url,
            ip: req.ip,
            userAgent: req.get('user-agent'),
        });
    }

    logResponse(req: any, res: any, responseTime: number) {
        this.logger.info('HTTP Response', {
            method: req.method,
            url: req.url,
            statusCode: res.statusCode,
            responseTime: `${responseTime}ms`,
        });
    }

    logDatabaseQuery(query: string, duration: number) {
        this.logger.debug('Database Query', {
            query,
            duration: `${duration}ms`,
        });
    }

    logCacheOperation(operation: string, key: string, hit: boolean) {
        this.logger.debug('Cache Operation', {
            operation,
            key,
            hit,
        });
    }

    logPerformance(operation: string, duration: number, metadata?: any) {
        this.logger.info('Performance Metric', {
            operation,
            duration: `${duration}ms`,
            ...metadata,
        });
    }

    logSecurity(event: string, userId?: string, metadata?: any) {
        this.logger.warn('Security Event', {
            event,
            userId,
            ...metadata,
        });
    }
}
