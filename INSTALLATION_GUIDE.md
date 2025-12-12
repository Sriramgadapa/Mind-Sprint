# 🚀 FitQuest - Final Installation & Testing Guide

## ⚡ Quick Start (5 Minutes)

### Step 1: Install Backend Dependencies
```bash
cd backend
npm install
```

**Expected output:**
```
added 250 packages in 45s
```

### Step 2: Install Mobile Dependencies
```bash
cd mobile
npm install
```

**Expected output:**
```
added 1200 packages in 90s
```

### Step 3: Start Redis
```bash
# Using Docker (recommended)
docker run -d -p 6379:6379 --name fitquest-redis redis:alpine

# Verify it's running
docker ps
```

### Step 4: Configure Environment
```bash
# Backend: Create .env file
cd backend
copy .env.example .env

# Edit .env with your settings
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_NAME=fitquest
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=your-super-secret-key-change-this
NODE_ENV=development
PORT=3000
```

### Step 5: Start Backend
```bash
cd backend
npm run start:dev
```

**Expected output:**
```
[info] [Bootstrap]: Redis connected successfully
[info] [Bootstrap]: 🚀 FitQuest Backend running on port 3000
[info] [Bootstrap]: 🏃 Fitness-Motivated Territory Game - Server Ready
```

### Step 6: Start Mobile App
```bash
cd mobile
npm start
```

**Expected output:**
```
› Metro waiting on exp://192.168.x.x:19000
› Scan the QR code above with Expo Go
```

### Step 7: Test the App

**On iOS:**
```
Press 'i' in terminal
```

**On Android:**
```
Press 'a' in terminal
```

**On Physical Device:**
```
1. Install Expo Go from App Store/Play Store
2. Scan QR code from terminal
3. App will load
```

---

## ✅ Verification Tests

### Test 1: Backend Health Check
```bash
curl http://localhost:3000/health
```

**Expected:**
```json
{
  "status": "ok",
  "timestamp": "2025-12-11T...",
  "uptime": 123.45,
  "database": "connected",
  "redis": "connected"
}
```

### Test 2: Register User
```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@fitquest.com",
    "password": "Test1234"
  }'
```

**Expected:**
```json
{
  "player": {...},
  "tokens": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

### Test 3: Track Fitness
```bash
curl -X POST http://localhost:3000/api/v1/fitness/track \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "playerId": "YOUR_PLAYER_ID",
    "steps": 5000,
    "distance": 3500,
    "duration": 2400
  }'
```

**Expected:**
```json
{
  "playerId": "...",
  "steps": 5000,
  "distance": 3500,
  "calories": 245,
  "activeMinutes": 40
}
```

---

## 📱 Mobile App Testing

### Test 1: Open App
- ✅ App loads without errors
- ✅ Login screen appears
- ✅ No console errors

### Test 2: Register/Login
- ✅ Fill registration form
- ✅ Submit successfully
- ✅ Redirect to dashboard

### Test 3: Fitness Dashboard
- ✅ See step count (starts at 0)
- ✅ See circular progress
- ✅ See stats cards
- ✅ Pull down to refresh

### Test 4: Start Workout
- ✅ Click "Start Workout" button
- ✅ GPS permission requested
- ✅ Location tracking starts
- ✅ Walk around
- ✅ See steps increase
- ✅ End workout
- ✅ See summary

### Test 5: Navigate Screens
- ✅ Tap "Weekly Stats" → Charts load
- ✅ Tap "Friends" → Friends list loads
- ✅ Tap "Shop" → Power-ups display
- ✅ Tap "Achievements" → Achievements show
- ✅ Tap "Quests" → Quests load
- ✅ Tap "Notifications" → Notifications show

### Test 6: API Integration
- ✅ All API calls succeed
- ✅ Data loads correctly
- ✅ Errors handled gracefully
- ✅ Loading states show
- ✅ Token refresh automatic

---

## 🐛 Troubleshooting

### Issue: Backend won't start
**Solution:**
```bash
# Check if port 3000 is in use
netstat -ano | findstr :3000

# Kill the process
taskkill /PID <PID> /F

# Restart backend
npm run start:dev
```

### Issue: Redis connection failed
**Solution:**
```bash
# Check if Redis is running
docker ps

# Start Redis if not running
docker start fitquest-redis

# Or create new container
docker run -d -p 6379:6379 --name fitquest-redis redis:alpine
```

### Issue: Database connection failed
**Solution:**
```bash
# Check PostgreSQL is running
psql -U postgres -c "SELECT version();"

# Create database if missing
psql -U postgres -c "CREATE DATABASE fitquest;"
psql -U postgres -d fitquest -c "CREATE EXTENSION postgis;"
```

### Issue: Mobile app won't load
**Solution:**
```bash
# Clear cache
cd mobile
rm -rf node_modules
npm install

# Clear Expo cache
expo start -c

# Restart Metro bundler
npm start
```

### Issue: GPS not working
**Solution:**
```
1. Check location permissions in phone settings
2. Enable "Location Services"
3. Grant permission to Expo Go
4. Restart app
```

### Issue: Steps not counting
**Solution:**
```
1. Check motion permissions
2. Enable "Motion & Fitness" in settings
3. Restart app
4. Walk a few steps to test
```

---

## 📊 Performance Expectations

### Backend
- **Startup Time:** 3-5 seconds
- **API Response:** <50ms (cached), <200ms (uncached)
- **Memory Usage:** ~300MB
- **CPU Usage:** <10% idle, <50% under load

### Mobile
- **App Size:** ~50MB
- **Cold Start:** <2 seconds
- **Screen Load:** <100ms
- **API Call:** <500ms
- **Battery Usage:** ~5% per hour (active tracking)

---

## ✅ Success Criteria

Your installation is successful if:

1. ✅ Backend starts without errors
2. ✅ Health check returns "ok"
3. ✅ Mobile app loads
4. ✅ Can register/login
5. ✅ Dashboard shows data
6. ✅ Can navigate all screens
7. ✅ API calls work
8. ✅ GPS tracking works
9. ✅ Steps count increases
10. ✅ No console errors

---

## 🎉 You're Ready!

If all tests pass, your FitQuest app is **100% ready to use**!

**Next Steps:**
1. Create your account
2. Start a workout
3. Walk around
4. Claim territory
5. Compete with friends
6. Earn achievements
7. Complete quests
8. Have fun! 🏃‍♂️🗺️🏆

---

**Need help? Check VERIFICATION_REPORT.md for detailed testing results!**
