// API Configuration - PRODUCTION
const API_URL = process.env.NODE_ENV === 'production'
    ? 'https://fitquest-api.onrender.com/api/v1'  // UPDATE THIS after Render deployment
    : 'http://localhost:3000/api/v1';

const WS_URL = process.env.NODE_ENV === 'production'
    ? 'wss://fitquest-api.onrender.com'  // UPDATE THIS after Render deployment
    : 'ws://localhost:3000';

// API Client
class APIClient {
    constructor() {
        this.baseURL = API_URL;
        this.token = localStorage.getItem('access_token');
    }

    async request(endpoint, options = {}) {
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers,
        };

        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                ...options,
                headers,
            });

            if (response.status === 401) {
                // Token expired, try refresh
                await this.refreshToken();
                return this.request(endpoint, options);
            }

            if (!response.ok) {
                const error = await response.json().catch(() => ({ message: response.statusText }));
                throw new Error(error.message || `API Error: ${response.statusText}`);
            }

            return await response.json();
        } catch (error) {
            console.error('API Request failed:', error);
            throw error;
        }
    }

    async refreshToken() {
        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) {
            this.logout();
            return;
        }

        try {
            const response = await fetch(`${this.baseURL}/auth/refresh`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refreshToken }),
            });

            const data = await response.json();
            this.token = data.accessToken;
            localStorage.setItem('access_token', data.accessToken);
            localStorage.setItem('refresh_token', data.refreshToken);
        } catch (error) {
            this.logout();
        }
    }

    logout() {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('player_id');
        window.location.href = '/login.html';
    }

    // Auth endpoints
    async register(username, email, password) {
        const data = await this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ username, email, password }),
        });

        this.token = data.tokens.accessToken;
        localStorage.setItem('access_token', data.tokens.accessToken);
        localStorage.setItem('refresh_token', data.tokens.refreshToken);
        localStorage.setItem('player_id', data.player.id);

        return data;
    }

    async login(email, password) {
        const data = await this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });

        this.token = data.tokens.accessToken;
        localStorage.setItem('access_token', data.tokens.accessToken);
        localStorage.setItem('refresh_token', data.tokens.refreshToken);
        localStorage.setItem('player_id', data.player.id);

        return data;
    }

    // Territory endpoints
    async submitLocation(pathPoints) {
        return this.request('/locations', {
            method: 'POST',
            body: JSON.stringify({ pathPoints }),
        });
    }

    async getMyTerritories() {
        const playerId = localStorage.getItem('player_id');
        return this.request(`/territories/user/${playerId}`);
    }

    async getTerritoryStats() {
        const playerId = localStorage.getItem('player_id');
        return this.request(`/territories/stats/${playerId}`);
    }

    async getTerritoriesInArea(bounds) {
        return this.request(`/territories/area?bounds=${JSON.stringify(bounds)}`);
    }

    // Leaderboard endpoints
    async getGlobalLeaderboard() {
        return this.request('/leaderboard/global');
    }

    async getCityLeaderboard(city) {
        return this.request(`/leaderboard/city/${city}`);
    }

    async getMyRank() {
        const playerId = localStorage.getItem('player_id');
        return this.request(`/leaderboard/rank/${playerId}`);
    }

    // Fitness endpoints
    async trackActivity(steps, distance, duration) {
        const playerId = localStorage.getItem('player_id');
        return this.request('/fitness/track', {
            method: 'POST',
            body: JSON.stringify({ playerId, steps, distance, duration }),
        });
    }

    async getDailySummary() {
        const playerId = localStorage.getItem('player_id');
        return this.request(`/fitness/daily/${playerId}`);
    }

    async getWeeklyStats() {
        const playerId = localStorage.getItem('player_id');
        return this.request(`/fitness/weekly/${playerId}`);
    }

    // Achievement endpoints
    async getAchievements() {
        const playerId = localStorage.getItem('player_id');
        return this.request(`/achievements/${playerId}`);
    }

    // AI endpoints
    async chatWithAI(message) {
        const playerId = localStorage.getItem('player_id');
        return this.request('/ai/chat', {
            method: 'POST',
            body: JSON.stringify({ playerId, message }),
        });
    }

    async getRecommendations() {
        const playerId = localStorage.getItem('player_id');
        return this.request(`/ai/recommendations/${playerId}`);
    }
}

// WebSocket Client
class WebSocketClient {
    constructor() {
        this.ws = null;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.handlers = new Map();
    }

    connect() {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        this.ws = new WebSocket(`${WS_URL}?token=${token}`);

        this.ws.onopen = () => {
            console.log('WebSocket connected');
            this.reconnectAttempts = 0;
        };

        this.ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            const handler = this.handlers.get(data.type);
            if (handler) {
                handler(data.payload);
            }
        };

        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
        };

        this.ws.onclose = () => {
            console.log('WebSocket disconnected');
            this.reconnect();
        };
    }

    reconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            setTimeout(() => this.connect(), 1000 * this.reconnectAttempts);
        }
    }

    on(eventType, handler) {
        this.handlers.set(eventType, handler);
    }

    send(type, payload) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type, payload }));
        }
    }

    disconnect() {
        if (this.ws) {
            this.ws.close();
        }
    }
}

// Export
const api = new APIClient();
const ws = new WebSocketClient();

// Auto-connect WebSocket if logged in
if (localStorage.getItem('access_token')) {
    ws.connect();
}

// Listen for territory updates
ws.on('territory_claimed', (data) => {
    console.log('Territory claimed:', data);
    // Update map
});

ws.on('territory_lost', (data) => {
    console.log('Territory lost:', data);
    if (typeof showNotification === 'function') {
        showNotification('Territory lost!', 'warning');
    }
});

ws.on('territory_attacked', (data) => {
    console.log('Territory under attack:', data);
    if (typeof showNotification === 'function') {
        showNotification(`Territory under attack by ${data.attacker}!`, 'danger');
    }
});

console.log('API Client initialized:', API_URL);
