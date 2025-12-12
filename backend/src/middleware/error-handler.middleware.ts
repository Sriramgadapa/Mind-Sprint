import {
    ExceptionFilter,
    Catch,
    ArgumentsHost,
    HttpException,
    HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { LoggerService } from '../services/logger.service';

// Custom error classes
export class ValidationError extends HttpException {
    constructor(message: string, errors?: any) {
        super({ message, errors }, HttpStatus.BAD_REQUEST);
    }
}

export class NotFoundError extends HttpException {
    constructor(resource: string) {
        super(`${resource} not found`, HttpStatus.NOT_FOUND);
    }
}

export class UnauthorizedError extends HttpException {
    constructor(message: string = 'Unauthorized') {
        super(message, HttpStatus.UNAUTHORIZED);
    }
}

export class ForbiddenError extends HttpException {
    constructor(message: string = 'Forbidden') {
        super(message, HttpStatus.FORBIDDEN);
    }
}

export class ConflictError extends HttpException {
    constructor(message: string) {
        super(message, HttpStatus.CONFLICT);
    }
}

export class RateLimitError extends HttpException {
    constructor(message: string = 'Too many requests') {
        super(message, HttpStatus.TOO_MANY_REQUESTS);
    }
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
    constructor(private readonly logger: LoggerService) { }

    catch(exception: unknown, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();

        let status = HttpStatus.INTERNAL_SERVER_ERROR;
        let message = 'Internal server error';
        let errors: any = undefined;

        if (exception instanceof HttpException) {
            status = exception.getStatus();
            const exceptionResponse = exception.getResponse();

            if (typeof exceptionResponse === 'object') {
                message = (exceptionResponse as any).message || message;
                errors = (exceptionResponse as any).errors;
            } else {
                message = exceptionResponse as string;
            }
        } else if (exception instanceof Error) {
            message = exception.message;
        }

        // Log the error
        this.logger.error(
            `${request.method} ${request.url} - ${message}`,
            exception instanceof Error ? exception.stack : undefined,
            'ExceptionFilter',
        );

        // Sanitize stack trace in production
        const errorResponse: any = {
            statusCode: status,
            timestamp: new Date().toISOString(),
            path: request.url,
            method: request.method,
            message,
        };

        if (errors) {
            errorResponse.errors = errors;
        }

        // Include stack trace only in development
        if (process.env.NODE_ENV === 'development' && exception instanceof Error) {
            errorResponse.stack = exception.stack;
        }

        response.status(status).json(errorResponse);
    }
}
