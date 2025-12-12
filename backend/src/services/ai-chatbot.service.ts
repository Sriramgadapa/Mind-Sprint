import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../entities/player.entity';

interface ChatMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
}

interface ChatContext {
    playerId: string;
    messages: ChatMessage[];
    playerStats?: any;
    currentLocation?: { lat: number; lon: number };
}

@Injectable()
export class AIChatbotService {
    private conversations: Map<string, ChatContext> = new Map();

    constructor(
        @InjectRepository(Player)
        private playerRepo: Repository<Player>,
    ) { }

    /**
     * Process user message and generate AI response
     */
    async chat(playerId: string, message: string, context?: any): Promise<string> {
        // Get or create conversation context
        let chatContext = this.conversations.get(playerId);
        if (!chatContext) {
            chatContext = {
                playerId,
                messages: [],
                playerStats: context?.stats,
                currentLocation: context?.location,
            };
            this.conversations.set(playerId, chatContext);
        }

        // Add user message
        chatContext.messages.push({
            role: 'user',
            content: message,
            timestamp: new Date(),
        });

        // Analyze intent and generate response
        const intent = this.analyzeIntent(message);
        const response = await this.generateResponse(intent, chatContext);

        // Add assistant response
        chatContext.messages.push({
            role: 'assistant',
            content: response,
            timestamp: new Date(),
        });

        return response;
    }

    /**
     * NLP-based intent analysis
     */
    private analyzeIntent(message: string): string {
        const lowerMessage = message.toLowerCase();

        // Greeting
        if (/(hi|hello|hey|greetings)/i.test(lowerMessage)) {
            return 'greeting';
        }

        // Help/How-to
        if (/(how|help|what|explain|guide)/i.test(lowerMessage)) {
            if (/claim|territory/i.test(lowerMessage)) return 'help_claim';
            if (/defend|defense/i.test(lowerMessage)) return 'help_defend';
            if (/takeover|capture|steal/i.test(lowerMessage)) return 'help_takeover';
            if (/leaderboard|rank/i.test(lowerMessage)) return 'help_leaderboard';
            return 'help_general';
        }

        // Stats inquiry
        if (/(my|stats|statistics|progress|score)/i.test(lowerMessage)) {
            return 'stats';
        }

        // Strategy advice
        if (/(strategy|tips|advice|improve|better)/i.test(lowerMessage)) {
            return 'strategy';
        }

        // Route suggestions
        if (/(route|path|where|walk|go)/i.test(lowerMessage)) {
            return 'route_suggestion';
        }

        // Achievements
        if (/(achievement|badge|unlock|reward)/i.test(lowerMessage)) {
            return 'achievements';
        }

        // Challenges
        if (/(challenge|compete|versus|vs)/i.test(lowerMessage)) {
            return 'challenges';
        }

        // Nearby info
        if (/(nearby|around|close|near)/i.test(lowerMessage)) {
            return 'nearby';
        }

        return 'general';
    }

    /**
     * Generate contextual response based on intent
     */
    private async generateResponse(intent: string, context: ChatContext): Promise<string> {
        switch (intent) {
            case 'greeting':
                return `Hey there, Territory Conqueror! 🗺️ Ready to expand your empire? I'm here to help you dominate the map!`;

            case 'help_claim':
                return `To claim territory:\n\n1. 🚶 Start walking - tap "Start Walking" on the map\n2. 📍 Your GPS path creates a 5m buffer zone\n3. 🗺️ Cells within your path become yours!\n4. 🛡️ Remember to defend daily by re-walking\n\nPro tip: Walk in loops to maximize area coverage!`;

            case 'help_defend':
                return `Daily Defense 101:\n\n🛡️ Territories need defense every 24 hours\n⏰ After 24h: Territory becomes VULNERABLE (yellow)\n⚠️ After 48h: Territory is LOST if not defended\n\n💡 Strategy: Set a daily reminder to re-walk your most valuable territories!`;

            case 'help_takeover':
                return `Conquest Strategy:\n\n⚔️ Walk through enemy territory\n📊 Need >30% overlap to capture\n🎯 Target vulnerable (yellow) cells first\n💪 Captured cells give 2x XP!\n\nRemember: The best offense is a good walking route!`;

            case 'stats':
                if (context.playerStats) {
                    return `Your Empire Stats:\n\n🗺️ Cells Owned: ${context.playerStats.cells || 0}\n📏 Area: ${context.playerStats.area || 0} m²\n🏆 Rank: #${context.playerStats.rank || '—'}\n🔥 Defense Streak: ${context.playerStats.streak || 0} days\n\nKeep conquering! 💪`;
                }
                return `I don't have your current stats. Try refreshing your profile!`;

            case 'strategy':
                return `Advanced Strategies:\n\n🎯 **Early Game**: Focus on claiming unclaimed areas\n⚔️ **Mid Game**: Target vulnerable enemy territories\n🛡️ **Late Game**: Defend your empire, strategic expansion\n\n💡 **Pro Tips**:\n- Walk during off-peak hours for easier captures\n- Create "territory corridors" to connect areas\n- Join challenges for bonus XP\n- Explore new neighborhoods for discovery bonuses`;

            case 'route_suggestion':
                return `🗺️ Route Recommendations:\n\n✨ **Exploration Route**: Visit 3 new neighborhoods (Discovery Bonus!)\n🏃 **Efficiency Route**: Re-walk all vulnerable territories\n⚔️ **Conquest Route**: Target top player's weakest cells\n\nWant me to generate a custom route based on your location?`;

            case 'achievements':
                return `🏆 Achievement Tips:\n\n🎯 **Quick Wins**:\n- Early Bird (6 AM walk)\n- Night Owl (10 PM walk)\n- First Steps (claim 1 cell)\n\n💪 **Long Term**:\n- Marathon Walker (100km)\n- Cartographer (1000 cells)\n- Territory King (Top 10)\n\nWhich achievement are you working on?`;

            case 'challenges':
                return `⚡ Challenge System:\n\n🏃 **Distance Race**: Most km in 24h\n🗺️ **Territory Rush**: Most cells claimed\n⚔️ **Conquest**: Most enemy captures\n🛡️ **Defense Master**: Perfect defense streak\n\nChallenge a friend to earn bonus XP and bragging rights!`;

            case 'nearby':
                return `👥 Nearby Activity:\n\n📍 Scanning your area...\n\n💡 I can help you find:\n- Nearby players to challenge\n- Vulnerable territories to capture\n- Unclaimed areas to explore\n- High-traffic zones for bonus XP\n\nWhat are you looking for?`;

            default:
                return `I'm your AI walking coach! 🤖\n\nI can help with:\n- Territory strategies\n- Route suggestions\n- Achievement tips\n- Challenge advice\n- Stats analysis\n\nWhat would you like to know?`;
        }
    }

    /**
     * Get personalized coaching tips
     */
    async getCoachingTips(playerId: string, stats: any): Promise<string[]> {
        const tips: string[] = [];

        // Defense reminder
        if (stats.vulnerableCells > 0) {
            tips.push(`⚠️ You have ${stats.vulnerableCells} vulnerable territories! Walk them today to keep ownership.`);
        }

        // Streak encouragement
        if (stats.defenseStreak >= 7) {
            tips.push(`🔥 Amazing ${stats.defenseStreak}-day streak! Keep it up for the Loyal Defender achievement!`);
        }

        // Expansion suggestion
        if (stats.cells < 50) {
            tips.push(`🗺️ You're doing great! Try exploring new areas to expand your territory faster.`);
        }

        // Leaderboard motivation
        if (stats.rank && stats.rank <= 20) {
            tips.push(`🏆 You're in the top 20! Push harder to break into the top 10!`);
        }

        // Challenge suggestion
        if (stats.challengesWon === 0) {
            tips.push(`⚡ Try your first challenge! Compete with friends for bonus XP.`);
        }

        return tips;
    }

    /**
     * Smart route generation using AI
     */
    async generateSmartRoute(
        playerId: string,
        currentLocation: { lat: number; lon: number },
        goal: 'explore' | 'defend' | 'conquer',
    ): Promise<any> {
        // AI-powered route optimization
        // In production, would use ML model for optimal routes

        return {
            goal,
            waypoints: [
                // Would generate based on goal and current map state
            ],
            estimatedDistance: 0,
            estimatedTime: 0,
            expectedRewards: {
                cells: 0,
                xp: 0,
                achievements: [],
            },
        };
    }

    /**
     * Sentiment analysis for player messages
     */
    private analyzeSentiment(message: string): 'positive' | 'negative' | 'neutral' {
        const positiveWords = ['great', 'awesome', 'love', 'amazing', 'good', 'thanks', 'excellent'];
        const negativeWords = ['bad', 'hate', 'difficult', 'hard', 'frustrated', 'lost', 'unfair'];

        const lowerMessage = message.toLowerCase();
        const hasPositive = positiveWords.some(word => lowerMessage.includes(word));
        const hasNegative = negativeWords.some(word => lowerMessage.includes(word));

        if (hasPositive && !hasNegative) return 'positive';
        if (hasNegative && !hasPositive) return 'negative';
        return 'neutral';
    }

    /**
     * Clear conversation history
     */
    clearConversation(playerId: string): void {
        this.conversations.delete(playerId);
    }
}
