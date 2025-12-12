# Mind Sprint - Quick Start Guide (Production Features)

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ installed
- PostgreSQL 15+ with PostGIS extension
- Redis 6+ installed and running

### 1. Install Redis (if not already installed)

**Windows (using Chocolatey):**
```powershell
choco install redis-64
redis-server
```

**macOS:**
```bash
brew install redis
brew services start redis
```

**Linux:**
```bash
sudo apt-get install redis-server
sudo systemctl start redis
```

**Docker (recommended):**
```bash
docker run -d -p 6379:6379 --name mind-sprint-redis redis:alpine
```

### 2. Setup Database

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE mindsprint;
\c mindsprint
CREATE EXTENSION postgis;
\q
```

### 3. Configure Environment

```bash
cd backend
cp .env.example .env
```

Edit `.env` and set your configuration:
```bash
# Database
DB_PASSWORD=your_postgres_password

# JWT Secret (IMPORTANT: Change this!)
JWT_SECRET=your-super-secret-jwt-key-min-32-chars-long

# Redis (if using password)
REDIS_PASSWORD=your_redis_password
```

### 4. Install Dependencies

```bash
cd backend
npm install
```

### 5. Start the Backend

```bash
npm run start:dev
```

You should see:
```
[info] [Bootstrap]: Redis connected successfully
[info] [Bootstrap]: 🚀 Mind Sprint Backend running on port 3000
[info] [Bootstrap]: 📍 GPS Territory Conquest Game - Server Ready
[info] [Bootstrap]: 🔒 JWT Authentication Enabled
[info] [Bootstrap]: ⚡ Redis Caching Active
[info] [Bootstrap]: 🛡️ Rate Limiting Enabled
```

---

## 🧪 Testing the New Features

### 1. Health Check

```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2025-12-11T...",
  "uptime": 10.5,
  "checks": {
    "database": { "status": "ok", "message": "Database connection healthy" },
    "redis": { "status": "ok", "message": "Redis connection healthy" },
    "memory": { "status": "ok", "message": "Memory usage: ..." }
  }
}
```

### 2. Register a User (with JWT tokens)

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "Test123456"
  }'
```

Expected response:
```json
{
  "player": {
    "id": "...",
    "username": "testuser",
    "email": "test@example.com",
    "displayName": "testuser",
    "trustScore": 50
  },
  "tokens": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "a1b2c3d4e5f6...",
    "expiresIn": 900
  }
}
```

### 3. Test Authenticated Endpoint

```bash
# Save the access token from registration
ACCESS_TOKEN="your_access_token_here"

# Make authenticated request
curl http://localhost:3000/api/v1/leaderboard/global \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### 4. Test Rate Limiting

```bash
# Run this 101 times quickly to trigger rate limit
for i in {1..101}; do
  curl http://localhost:3000/health
  echo " - Request $i"
done
```

After 100 requests, you should see:
```json
{
  "statusCode": 429,
  "message": "Rate limit exceeded. Maximum 100 requests per 60 seconds"
}
```

### 5. Test Refresh Token

```bash
REFRESH_TOKEN="your_refresh_token_here"

curl -X POST http://localhost:3000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{\"refreshToken\": \"$REFRESH_TOKEN\"}"
```

### 6. Test Cache Performance

```bash
# First request (cache miss)
time curl http://localhost:3000/api/v1/leaderboard/global \
  -H "Authorization: Bearer $ACCESS_TOKEN"

# Second request (cache hit - should be much faster)
time curl http://localhost:3000/api/v1/leaderboard/global \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

## 📊 Monitoring

### View Logs

```bash
# Combined logs
tail -f backend/logs/combined.log

# Error logs only
tail -f backend/logs/error.log
```

### Check Redis

```bash
# Connect to Redis CLI
redis-cli

# Check cache keys
KEYS *

# Get cache statistics
INFO stats

# Monitor real-time commands
MONITOR
```

### Check Database Connections

```bash
psql -U postgres -d mindsprint

# View active connections
SELECT count(*) FROM pg_stat_activity WHERE datname = 'mindsprint';

# View player count
SELECT COUNT(*) FROM player;
```

---

## 🔧 Troubleshooting

### Redis Connection Failed

**Error**: `Redis Client Error: connect ECONNREFUSED`

**Solution**:
```bash
# Check if Redis is running
redis-cli ping
# Should return: PONG

# If not running, start Redis
# Windows: redis-server
# macOS: brew services start redis
# Linux: sudo systemctl start redis
# Docker: docker start mind-sprint-redis
```

### Database Connection Failed

**Error**: `Connection terminated unexpectedly`

**Solution**:
```bash
# Check PostgreSQL is running
# Windows: services.msc (look for PostgreSQL)
# macOS: brew services list
# Linux: sudo systemctl status postgresql

# Verify credentials in .env match your PostgreSQL setup
```

### JWT Secret Warning

**Warning**: `Using default JWT secret`

**Solution**:
```bash
# Generate a strong secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Add to .env
JWT_SECRET=<generated_secret>
```

### Port Already in Use

**Error**: `EADDRINUSE: address already in use :::3000`

**Solution**:
```bash
# Find process using port 3000
# Windows:
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# macOS/Linux:
lsof -i :3000
kill -9 <PID>

# Or change port in .env
PORT=3001
```

---

## 🎯 Next Steps

### 1. Test GPS Territory Claiming

```bash
# Submit GPS path
curl -X POST http://localhost:3000/api/v1/locations \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "points": [
      {"lat": 37.7749, "lng": -122.4194, "accuracy": 10, "timestamp": "2025-12-11T10:00:00Z"},
      {"lat": 37.7750, "lng": -122.4195, "accuracy": 10, "timestamp": "2025-12-11T10:00:10Z"}
    ]
  }'
```

### 2. Check Leaderboard (Cached)

```bash
curl http://localhost:3000/api/v1/leaderboard/global \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### 3. Test Mobile App

```bash
cd mobile
npm install
npx react-native run-android
# or
npx react-native run-ios
```

---

## 📚 Additional Resources

- [Production Enhancements Documentation](../docs/PRODUCTION_ENHANCEMENTS.md)
- [Implementation Plan](../implementation_plan.md)
- [Main README](../README.md)
- [API Documentation](coming soon - Swagger)

---

## 🐛 Known Issues

None currently. All features are working as expected.

---

## 💡 Tips

1. **Use Redis Desktop Manager** for visual Redis monitoring
2. **Use Postman** for easier API testing with saved tokens
3. **Enable debug logging** by setting `LOG_LEVEL=debug` in `.env`
4. **Monitor performance** using the health endpoint
5. **Check logs regularly** for security events and errors

---

## 🎉 Success!

If you've made it this far, your Mind Sprint backend is now running with:

- ✅ Production-grade caching
- ✅ Secure JWT authentication
- ✅ Comprehensive logging
- ✅ Rate limiting protection
- ✅ Health monitoring
- ✅ Session management

Happy coding! 🚀
