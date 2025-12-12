import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../entities/player.entity';
import { UnauthorizedError } from '../middleware/error-handler.middleware';

export interface JwtPayload {
    sub: string; // User ID
    email: string;
    username: string;
    iat?: number;
    exp?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
        });
    }

    async validate(payload: JwtPayload) {
        const player = await this.playerRepo.findOne({
            where: { id: payload.sub },
        });

        if (!player) {
            throw new UnauthorizedError('User not found');
        }

        // Attach user to request
        return {
            id: player.id,
            email: player.email,
            username: player.username,
        };
    }
}
