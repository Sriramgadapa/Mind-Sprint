import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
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

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
    constructor(private reflector: Reflector) {
        super();
    }

    canActivate(context: ExecutionContext) {
        // #region agent log
        const request = context.switchToHttp().getRequest();
        const hasAuthHeader = !!request.headers?.authorization;
        log({location:'jwt-auth.guard.ts:11',message:'JWT guard canActivate called',data:{path:request.path,method:request.method,hasAuthHeader,isBearer:hasAuthHeader&&request.headers.authorization?.startsWith('Bearer')},sessionId:'debug-session',runId:'run1',hypothesisId:'E'});
        // #endregion
        // Check if route is marked as public
        const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [
            context.getHandler(),
            context.getClass(),
        ]);

        // #region agent log
        log({location:'jwt-auth.guard.ts:19',message:'JWT guard public check',data:{isPublic},sessionId:'debug-session',runId:'run1',hypothesisId:'E'});
        // #endregion

        if (isPublic) {
            return true;
        }

        // #region agent log
        log({location:'jwt-auth.guard.ts:24',message:'JWT guard calling super.canActivate',data:{},sessionId:'debug-session',runId:'run1',hypothesisId:'E'});
        // #endregion
        return super.canActivate(context);
    }
}

// Decorator to mark routes as public
import { SetMetadata } from '@nestjs/common';
export const Public = () => SetMetadata('isPublic', true);
