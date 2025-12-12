import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { APP_FILTER, APP_PIPE, APP_GUARD } from '@nestjs/core';

// Entities
import { Player } from './entities/player.entity';
import { Cell } from './entities/cell.entity';
import { LocationSubmission } from './entities/location-submission.entity';
import { TerritoryHistory } from './entities/territory-history.entity';
import { Friendship } from './entities/friendship.entity';
import { Team, TeamMember } from './entities/team.entity';
import { PowerUp, PlayerPowerUp } from './entities/powerup.entity';
import { Event, EventParticipant } from './entities/event.entity';
import { Quest, PlayerQuest } from './entities/quest.entity';
import { FitnessMetrics, FitnessGoals, WorkoutSession, FitnessAchievement } from './entities/fitness.entity';

// Services
import { LocationService } from './services/location.service';
import { TerritoryService } from './services/territory.service';
import { DefenseService } from './services/defense.service';
import { AuthService } from './services/auth.service';
import { LeaderboardService } from './services/leaderboard.service';
import { AIChatbotService } from './services/ai-chatbot.service';
import { AIRecommendationService } from './services/ai-recommendation.service';
import { AnnouncementService } from './services/announcement.service';
import { CacheService } from './services/cache.service';
import { LoggerService } from './services/logger.service';
import { SessionService } from './services/session.service';
import { RewardService } from './services/reward.service';
import { AchievementService } from './services/achievement.service';
import { ChallengeService } from './services/challenge.service';
import { AnalyticsService } from './services/analytics.service';
import { NotificationService } from './services/notification.service';
import { FriendService } from './services/friend.service';
import { PowerUpService } from './services/powerup.service';
import { FitnessService } from './services/fitness.service';
import { TeamService } from './services/team.service';
import { EventService } from './services/event.service';
import { QuestService } from './services/quest.service';

// Controllers
import { LocationController } from './controllers/location.controller';
import { TerritoryController } from './controllers/territory.controller';
import { AuthController } from './controllers/auth.controller';
import { LeaderboardController } from './controllers/leaderboard.controller';
import { AIController } from './controllers/ai.controller';
import { AnnouncementController } from './controllers/announcement.controller';
import { HealthController } from './controllers/health.controller';
import { NotificationController } from './controllers/notification.controller';
import { FriendController } from './controllers/friend.controller';
import { PowerUpController } from './controllers/powerup.controller';
import { FitnessController } from './controllers/fitness.controller';
import { TeamController } from './controllers/team.controller';
import { EventController } from './controllers/event.controller';
import { QuestController } from './controllers/quest.controller';

// Gateways
import { EventsGateway } from './gateways/events.gateway';

// Auth
import { JwtStrategy } from './auth/jwt.strategy';
import { JwtAuthGuard } from './auth/jwt-auth.guard';

// Middleware & Filters
import { GlobalExceptionFilter } from './middleware/error-handler.middleware';
import { RateLimitMiddleware } from './middleware/rate-limit.middleware';
import { ValidationPipe } from './pipes/validation.pipe';

@Module({
    imports: [
        // Environment configuration
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '.env',
        }),

        // Database connection
        TypeOrmModule.forRoot({
            type: 'postgres',
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT) || 5432,
            username: process.env.DB_USERNAME || 'postgres',
            password: process.env.DB_PASSWORD || 'postgres',
            database: process.env.DB_NAME || 'mindsprint',
            entities: [
                Player,
                Cell,
                LocationSubmission,
                TerritoryHistory,
                Friendship,
                Team,
                TeamMember,
                PowerUp,
                PlayerPowerUp,
                Event,
                EventParticipant,
                Quest,
                PlayerQuest,
                FitnessMetrics,
                FitnessGoals,
                WorkoutSession,
                FitnessAchievement,
            ],
            synchronize: process.env.NODE_ENV === 'development', // Only in dev!
            logging: process.env.NODE_ENV === 'development',
        }),

        // TypeORM repositories
        TypeOrmModule.forFeature([
            Player,
            Cell,
            LocationSubmission,
            TerritoryHistory,
            Friendship,
            Team,
            TeamMember,
            PowerUp,
            PlayerPowerUp,
            Event,
            EventParticipant,
            Quest,
            PlayerQuest,
            FitnessMetrics,
            FitnessGoals,
            WorkoutSession,
            FitnessAchievement,
        ]),

        // Scheduled tasks (for daily defense checks)
        ScheduleModule.forRoot(),

        // Passport authentication
        PassportModule.register({ defaultStrategy: 'jwt' }),

        // JWT configuration
        JwtModule.register({
            secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
            signOptions: {
                expiresIn: '15m', // Access token expires in 15 minutes
            },
        }),
    ],
    controllers: [
        LocationController,
        TerritoryController,
        AuthController,
        LeaderboardController,
        AIController,
        AnnouncementController,
        HealthController,
        NotificationController,
        FriendController,
        PowerUpController,
        FitnessController,
        TeamController,
        EventController,
        QuestController,
    ],
    providers: [
        // Core Services
        LocationService,
        TerritoryService,
        DefenseService,
        AuthService,
        LeaderboardService,
        AIChatbotService,
        AIRecommendationService,
        AnnouncementService,

        // New Infrastructure Services
        CacheService,
        LoggerService,
        SessionService,

        // Game Services
        RewardService,
        AchievementService,
        ChallengeService,
        AnalyticsService,

        // Advanced Features
        NotificationService,
        FriendService,
        PowerUpService,
        FitnessService,
        TeamService,
        EventService,
        QuestService,

        // Gateway
        EventsGateway,

        // Auth
        JwtStrategy,

        // Global providers
        {
            provide: APP_FILTER,
            useClass: GlobalExceptionFilter,
        },
        {
            provide: APP_PIPE,
            useClass: ValidationPipe,
        },
        {
            provide: APP_GUARD,
            useClass: JwtAuthGuard,
        },
    ],
})
export class AppModule implements NestModule {
    configure(consumer: MiddlewareConsumer) {
        consumer
            .apply(RateLimitMiddleware)
            .forRoutes('*'); // Apply rate limiting to all routes
    }
}
