import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { AuthService } from '../services/auth.service';
import { Public } from '../auth/jwt-auth.guard';
import { IsString, IsEmail, MinLength } from 'class-validator';
import { appendFileSync, mkdirSync } from 'fs';
import { join, resolve } from 'path';

// Simple, reliable logging to workspace root
const LOG_PATH = join(process.cwd().replace(/[/\\]backend.*$/, '').replace(/[/\\]dist.*$/, ''), '.cursor', 'debug.log');
const log = (data: any) => {
    const logData = {...data, timestamp: Date.now(), cwd: process.cwd()};
    // Always log to console first
    console.log('[DEBUG]', JSON.stringify(logData));
    try {
        const logDir = join(process.cwd().replace(/[/\\]backend.*$/, '').replace(/[/\\]dist.*$/, ''), '.cursor');
        mkdirSync(logDir, { recursive: true });
        appendFileSync(LOG_PATH, JSON.stringify(logData)+'\n');
    } catch(e) {
        console.error('[DEBUG LOG ERROR]', e, 'LOG_PATH:', LOG_PATH);
    }
};

class RegisterDto {
    @IsString()
    @MinLength(3)
    username: string;

    @IsEmail()
    email: string;

    @IsString()
    @MinLength(8)
    password: string;
}

class LoginDto {
    @IsString()
    username: string;

    @IsString()
    password: string;
}

@Controller('auth')
export class AuthController {
    constructor(private authService: AuthService) { }

    @Post('register')
    @Public()
    async register(@Body() dto: RegisterDto): Promise<any> {
        // #region agent log
        log({location:'auth.controller.ts:19',message:'Register endpoint called',data:{username:dto.username,email:dto.email},sessionId:'debug-session',runId:'run1',hypothesisId:'A'});
        // #endregion
        try {
            // #region agent log
            log({location:'auth.controller.ts:23',message:'Calling authService.register',data:{username:dto.username},sessionId:'debug-session',runId:'run1',hypothesisId:'A'});
            // #endregion
            const result = await this.authService.register(
                dto.username,
                dto.email,
                dto.password,
            );

            // #region agent log
            log({location:'auth.controller.ts:30',message:'AuthService.register returned',data:{hasPlayer:!!result.player,hasTokens:!!result.tokens,playerId:result?.player?.id,hasAccessToken:!!result?.tokens?.accessToken,hasRefreshToken:!!result?.tokens?.refreshToken},sessionId:'debug-session',runId:'run1',hypothesisId:'A'});
            // #endregion

            const response = {
                success: true,
                player: {
                    id: result.player.id,
                    username: result.player.username,
                    email: result.player.email,
                },
                tokens: result.tokens,
            };
            // #region agent log
            log({location:'auth.controller.ts:38',message:'Register response prepared',data:{hasTokens:!!response.tokens},sessionId:'debug-session',runId:'run1',hypothesisId:'A'});
            // #endregion
            return response;
        } catch (error) {
            // #region agent log
            log({location:'auth.controller.ts:41',message:'Register error caught',data:{errorMessage:error.message,errorType:error.constructor.name},sessionId:'debug-session',runId:'run1',hypothesisId:'A'});
            // #endregion
            return {
                success: false,
                error: error.message,
            };
        }
    }

    @Post('login')
    @Public()
    async login(@Body() dto: LoginDto): Promise<any> {
        // #region agent log
        log({location:'auth.controller.ts:46',message:'Login endpoint called',data:{username:dto.username},sessionId:'debug-session',runId:'run1',hypothesisId:'A'});
        // #endregion
        try {
            // #region agent log
            log({location:'auth.controller.ts:50',message:'Calling authService.login',data:{username:dto.username},sessionId:'debug-session',runId:'run1',hypothesisId:'A'});
            // #endregion
            const result = await this.authService.login(dto.username, dto.password);

            // #region agent log
            log({location:'auth.controller.ts:53',message:'AuthService.login returned',data:{hasPlayer:!!result.player,hasTokens:!!result.tokens,playerId:result?.player?.id,hasAccessToken:!!result?.tokens?.accessToken,hasRefreshToken:!!result?.tokens?.refreshToken},sessionId:'debug-session',runId:'run1',hypothesisId:'A'});
            // #endregion

            const response = {
                success: true,
                player: {
                    id: result.player.id,
                    username: result.player.username,
                    email: result.player.email,
                    totalCells: result.player.totalCellsOwned,
                    totalArea: result.player.totalAreaM2,
                },
                tokens: result.tokens,
            };
            // #region agent log
            log({location:'auth.controller.ts:63',message:'Login response prepared',data:{hasTokens:!!response.tokens},sessionId:'debug-session',runId:'run1',hypothesisId:'A'});
            // #endregion
            return response;
        } catch (error) {
            // #region agent log
            log({location:'auth.controller.ts:67',message:'Login error caught',data:{errorMessage:error.message,errorType:error.constructor.name},sessionId:'debug-session',runId:'run1',hypothesisId:'A'});
            // #endregion
            return {
                success: false,
                error: error.message,
            };
        }
    }

    @Get('me/:id')
    async getMe(@Param('id') id: string) {
        const player = await this.authService.getPlayer(id);

        if (!player) {
            return { success: false, error: 'Player not found' };
        }

        return {
            success: true,
            player: {
                id: player.id,
                username: player.username,
                displayName: player.displayName,
                totalCells: player.totalCellsOwned,
                totalArea: player.totalAreaM2,
                city: player.city,
                state: player.state,
                country: player.country,
            },
        };
    }
}
