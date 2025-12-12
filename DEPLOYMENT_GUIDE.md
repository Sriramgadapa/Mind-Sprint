# 🏃 FitQuest - Quick Start & Deployment Guide

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 15+ with PostGIS
- Redis 6+
- npm or yarn

---

## 📦 Installation

### 1. Clone & Install Dependencies

```bash
# Backend
cd backend
npm install

# Mobile
cd ../mobile
npm install
```

### 2. Set Up PostgreSQL with PostGIS

```bash
# Install PostGIS extension
psql -U postgres
CREATE DATABASE fitquest;
\c fitquest
CREATE EXTENSION postgis;
```

### 3. Set Up Redis

```bash
# Using Docker (recommended)
docker run -d -p 6379:6379 --name fitquest-redis redis:alpine

# Or install locally
# macOS: brew install redis
# Ubuntu: sudo apt-get install redis-server
# Windows: Download from https://redis.io/download
```

### 4. Configure Environment Variables

```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_NAME=fitquest

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRATION=15m
REFRESH_TOKEN_EXPIRATION=7d

# Server
NODE_ENV=development
PORT=3000

# CORS
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:19006

# Logging
LOG_LEVEL=info

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=100
```

---

## 🏃 Running the Application

### Backend

```bash
cd backend

# Development mode (with hot reload)
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

You should see:
```
[info] [Bootstrap]: Redis connected successfully
[info] [Bootstrap]: 🚀 FitQuest Backend running on port 3000
[info] [Bootstrap]: 🏃 Fitness-Motivated Territory Game - Server Ready
[info] [Bootstrap]: 🔒 JWT Authentication Enabled
[info] [Bootstrap]: ⚡ Redis Caching Active
[info] [Bootstrap]: 🛡️ Rate Limiting Enabled
```

### Mobile App

```bash
cd mobile

# Start Expo development server
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator
npm run android

# Run on web
npm run web
```

---

## 🧪 Testing the Features

### 1. Health Check

```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2025-12-11T13:40:00.000Z",
  "uptime": 123.45,
  "database": "connected",
  "redis": "connected",
  "memory": {
    "used": "150 MB",
    "total": "2048 MB"
  }
}
```

### 2. Register User

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "fituser",
    "email": "fit@example.com",
    "password": "FitQuest123"
  }'
```

Save the `accessToken` from the response.

### 3. Track Fitness Activity

```bash
curl -X POST http://localhost:3000/api/v1/fitness/track \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "playerId": "YOUR_PLAYER_ID",
    "steps": 5000,
    "distance": 3500,
    "duration": 2400,
    "weight": 70
  }'
```

### 4. Get Daily Fitness Summary

```bash
curl http://localhost:3000/api/v1/fitness/summary/daily/YOUR_PLAYER_ID \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### 5. Get Fitness Leaderboard

```bash
curl http://localhost:3000/api/v1/fitness/leaderboard?timeframe=weekly \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## 🚀 Production Deployment

### Option 1: Docker Deployment

#### Create Dockerfile

```dockerfile
# backend/Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["npm", "run", "start:prod"]
```

#### Create docker-compose.yml

```yaml
version: '3.8'

services:
  postgres:
    image: postgis/postgis:15-3.3-alpine
    environment:
      POSTGRES_DB: fitquest
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  backend:
    build: ./backend
    ports:
      - "3000:3000"
    environment:
      NODE_ENV: production
      DB_HOST: postgres
      REDIS_HOST: redis
      JWT_SECRET: ${JWT_SECRET}
    depends_on:
      - postgres
      - redis

volumes:
  postgres_data:
  redis_data:
```

#### Deploy

```bash
docker-compose up -d
```

---

### Option 2: AWS Deployment

#### Services Needed:
- **EC2** or **ECS** for backend
- **RDS PostgreSQL** with PostGIS
- **ElastiCache Redis**
- **S3** for static assets
- **CloudFront** for CDN
- **Route 53** for DNS

#### Steps:

1. **Create RDS PostgreSQL Instance**
   ```bash
   aws rds create-db-instance \
     --db-instance-identifier fitquest-db \
     --db-instance-class db.t3.micro \
     --engine postgres \
     --engine-version 15.3 \
     --master-username postgres \
     --master-user-password YOUR_PASSWORD \
     --allocated-storage 20
   ```

2. **Create ElastiCache Redis**
   ```bash
   aws elasticache create-cache-cluster \
     --cache-cluster-id fitquest-redis \
     --cache-node-type cache.t3.micro \
     --engine redis \
     --num-cache-nodes 1
   ```

3. **Deploy Backend to EC2/ECS**
   - Use PM2 for process management
   - Configure Nginx as reverse proxy
   - Set up SSL with Let's Encrypt

---

### Option 3: Heroku Deployment

```bash
# Install Heroku CLI
npm install -g heroku

# Login
heroku login

# Create app
heroku create fitquest-api

# Add PostgreSQL
heroku addons:create heroku-postgresql:hobby-dev

# Add Redis
heroku addons:create heroku-redis:hobby-dev

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your-secret-key

# Deploy
git push heroku main

# Run migrations
heroku run npm run migration:run
```

---

## 📱 Mobile App Deployment

### iOS (App Store)

1. **Configure app.json**
   ```json
   {
     "expo": {
       "name": "FitQuest",
       "slug": "fitquest",
       "version": "1.0.0",
       "ios": {
         "bundleIdentifier": "com.fitquest.app",
         "buildNumber": "1.0.0"
       }
     }
   }
   ```

2. **Build**
   ```bash
   eas build --platform ios
   ```

3. **Submit to App Store**
   ```bash
   eas submit --platform ios
   ```

### Android (Google Play)

1. **Configure app.json**
   ```json
   {
     "expo": {
       "android": {
         "package": "com.fitquest.app",
         "versionCode": 1
       }
     }
   }
   ```

2. **Build**
   ```bash
   eas build --platform android
   ```

3. **Submit to Google Play**
   ```bash
   eas submit --platform android
   ```

---

## 🔧 Configuration

### Database Migrations

```bash
# Generate migration
npm run migration:generate -- -n AddFitnessEntities

# Run migrations
npm run migration:run

# Revert migration
npm run migration:revert
```

### Seed Data

```bash
# Seed initial data
npm run seed
```

---

## 📊 Monitoring

### Health Checks

- **Liveness**: `GET /health/live`
- **Readiness**: `GET /health/ready`
- **Full Health**: `GET /health`

### Logging

Logs are stored in:
- `backend/logs/error.log` - Error logs
- `backend/logs/combined.log` - All logs

### Metrics

Monitor these key metrics:
- API response time
- Cache hit rate
- Active users
- Database connections
- Redis memory usage

---

## 🐛 Troubleshooting

### Redis Connection Failed

```bash
# Check Redis is running
redis-cli ping

# Should return: PONG
```

### Database Connection Failed

```bash
# Check PostgreSQL is running
psql -U postgres -c "SELECT version();"

# Check PostGIS extension
psql -U postgres -d fitquest -c "SELECT PostGIS_version();"
```

### Port Already in Use

```bash
# Find process using port 3000
lsof -i :3000

# Kill process
kill -9 PID
```

---

## 🔐 Security Checklist

Before going to production:

- [ ] Change `JWT_SECRET` to a strong random string
- [ ] Set `NODE_ENV=production`
- [ ] Enable HTTPS/SSL
- [ ] Configure CORS properly
- [ ] Set up database backups
- [ ] Enable Redis password
- [ ] Configure rate limiting
- [ ] Set up monitoring/alerts
- [ ] Review error handling
- [ ] Audit dependencies

---

## 📚 Additional Resources

- [API Documentation](./docs/API.md)
- [Database Schema](./docs/SCHEMA.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [Contributing Guide](./CONTRIBUTING.md)

---

## 🆘 Support

- **Issues**: [GitHub Issues](https://github.com/yourusername/fitquest/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/fitquest/discussions)
- **Email**: support@fitquest.com

---

**FitQuest - Conquer your city, conquer your fitness! 🏃‍♂️🗺️🏆**
