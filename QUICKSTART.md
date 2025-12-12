# Quick Start Guide

## Backend Setup (5 minutes)

1. **Install dependencies:**
```bash
cd backend
npm install
```

2. **Set up PostgreSQL:**
```bash
# Install PostgreSQL 15+ with PostGIS
# Windows: Download from https://www.postgresql.org/download/windows/
# Mac: brew install postgresql postgis
# Linux: sudo apt-get install postgresql-15 postgresql-15-postgis-3

# Create database
psql -U postgres
CREATE DATABASE mindsprint;
\c mindsprint
CREATE EXTENSION postgis;
\q
```

3. **Configure environment:**
```bash
cp .env.example .env
# Edit .env with your database password
```

4. **Start backend:**
```bash
npm run start:dev
```

Backend will run on `http://localhost:3000`

---

## Web Demo (Instant - No Installation!)

1. **Start backend** (see above)

2. **Open web demo:**
```bash
# Just open in browser:
mobile/web-demo.html
```

3. **Allow location access** when prompted

4. **Click "Start Walking"** and move around (or simulate movement)

5. **Click "Stop & Claim Territory"** to submit to backend

---

## Mobile App (React Native)

### Prerequisites
- Node.js 18+
- React Native development environment
- Android Studio or Xcode

### Setup

1. **Install dependencies:**
```bash
cd mobile
npm install
```

2. **iOS:**
```bash
cd ios
pod install
cd ..
npx react-native run-ios
```

3. **Android:**
```bash
npx react-native run-android
```

---

## Testing the Game

### 1. Register a Player
```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "player1",
    "email": "player1@example.com",
    "password": "password123"
  }'
```

### 2. Submit GPS Path
Use the web demo or:
```bash
curl -X POST http://localhost:3000/api/v1/locations \
  -H "Content-Type: application/json" \
  -d '{
    "player_id": "YOUR_PLAYER_ID",
    "device_id": "test-device",
    "points": [
      {"lat": 37.7749, "lon": -122.4194, "timestamp": "2025-12-11T10:00:00Z", "accuracy": 10, "speed": 1.5, "steps": 0},
      {"lat": 37.7750, "lon": -122.4195, "timestamp": "2025-12-11T10:00:05Z", "accuracy": 10, "speed": 1.5, "steps": 50}
    ]
  }'
```

### 3. Check Leaderboard
```bash
curl http://localhost:3000/api/v1/leaderboard/global
```

### 4. View Player Territory
```bash
curl http://localhost:3000/api/v1/territories/user/YOUR_PLAYER_ID
```

---

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Create account
- `POST /api/v1/auth/login` - Login
- `GET /api/v1/auth/me/:id` - Get profile

### Location & Territory
- `POST /api/v1/locations` - Submit GPS path
- `GET /api/v1/territories/user/:userId` - Get player's territories
- `GET /api/v1/territories/area` - Get territories in map bounds
- `GET /api/v1/territories/stats/:userId` - Get player stats

### Leaderboards
- `GET /api/v1/leaderboard/global` - Global rankings
- `GET /api/v1/leaderboard/city/:city` - City rankings
- `GET /api/v1/leaderboard/rank/:playerId` - Player's rank

---

## Features Implemented

✅ GPS tracking with accuracy filtering (≤20m)
✅ Speed validation (≤15 km/h walking cap)
✅ H3 spatial indexing (resolution 10)
✅ Territory buffering (5m radius)
✅ Territory claiming and ownership
✅ Takeover mechanics
✅ Daily defense mechanism (24h/48h timers)
✅ Anti-cheat detection (speed, teleport, sensor fusion)
✅ Leaderboards (global, city)
✅ Real-time visualization (web demo)
✅ Player authentication
✅ Territory statistics

---

## Troubleshooting

**Backend won't start:**
- Check PostgreSQL is running: `pg_isready`
- Verify database exists: `psql -U postgres -l`
- Check .env configuration

**Web demo can't connect:**
- Ensure backend is running on port 3000
- Check browser console for errors
- Allow location permissions

**Mobile app issues:**
- Clear cache: `npx react-native start --reset-cache`
- Rebuild: `cd android && ./gradlew clean`
- Check location permissions in device settings

---

## Next Steps

1. **Test with multiple players** - Create 2+ accounts and test territory capture
2. **Walk around** - Use the web demo or mobile app to claim real territory
3. **Check leaderboards** - See rankings update in real-time
4. **Add features** - WebSocket real-time updates, push notifications, etc.

Enjoy conquering the world! 🗺️🚶‍♂️
