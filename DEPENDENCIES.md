# 📦 FitQuest - Required Dependencies Installation

## Backend Dependencies

```bash
cd backend

# Install all backend dependencies
npm install

# Core dependencies (if not already installed)
npm install @nestjs/common @nestjs/core @nestjs/platform-express
npm install @nestjs/typeorm typeorm pg
npm install @nestjs/config @nestjs/schedule
npm install @nestjs/jwt @nestjs/passport passport passport-jwt
npm install redis
npm install bcrypt uuid
npm install h3-js @turf/turf
npm install winston winston-daily-rotate-file
npm install class-validator class-transformer
npm install dotenv

# Dev dependencies
npm install -D @types/node @types/bcrypt @types/passport-jwt
npm install -D typescript ts-node
```

## Mobile Dependencies

```bash
cd mobile

# Install all mobile dependencies
npm install

# Core React Native & Expo
npm install expo expo-status-bar
npm install react react-native
npm install react-dom react-native-web

# Navigation
npm install @react-navigation/native @react-navigation/stack @react-navigation/bottom-tabs
npm install react-native-screens react-native-safe-area-context

# API & Storage
npm install axios
npm install @react-native-async-storage/async-storage

# Maps & Location
npm install react-native-maps
npm install mapbox-gl
npm install expo-location

# Sensors
npm install expo-sensors

# UI Components
npm install expo-linear-gradient
npm install react-native-progress
npm install react-native-chart-kit
npm install react-native-svg

# Notifications
npm install expo-notifications
npm install @react-native-firebase/app @react-native-firebase/messaging

# Health Integration (optional)
npm install react-native-health
npm install react-native-google-fit

# Dev dependencies
npm install -D @types/react @types/react-native
npm install -D typescript
```

## Quick Install Script

### For Windows (PowerShell)

```powershell
# backend-install.ps1
cd backend
npm install
cd ..

# mobile-install.ps1
cd mobile
npm install
expo install expo-location expo-sensors expo-linear-gradient
cd ..
```

### For macOS/Linux (Bash)

```bash
#!/bin/bash
# install-all.sh

echo "Installing backend dependencies..."
cd backend
npm install
cd ..

echo "Installing mobile dependencies..."
cd mobile
npm install
expo install expo-location expo-sensors expo-linear-gradient
cd ..

echo "✅ All dependencies installed!"
```

## Verify Installation

### Backend
```bash
cd backend
npm run start:dev
```

Expected output:
```
[info] [Bootstrap]: Redis connected successfully
[info] [Bootstrap]: 🚀 FitQuest Backend running on port 3000
```

### Mobile
```bash
cd mobile
npm start
```

Expected output:
```
› Metro waiting on exp://192.168.x.x:19000
› Scan the QR code above with Expo Go (Android) or the Camera app (iOS)
```

## Common Issues & Fixes

### Issue: Redis connection failed
**Fix:**
```bash
# Start Redis
docker run -d -p 6379:6379 redis:alpine
# or
redis-server
```

### Issue: PostgreSQL connection failed
**Fix:**
```bash
# Check PostgreSQL is running
psql -U postgres -c "SELECT version();"

# Create database
psql -U postgres -c "CREATE DATABASE fitquest;"
psql -U postgres -d fitquest -c "CREATE EXTENSION postgis;"
```

### Issue: Expo modules not found
**Fix:**
```bash
cd mobile
expo install expo-location expo-sensors
npx expo prebuild --clean
```

### Issue: TypeScript errors
**Fix:**
```bash
# Backend
cd backend
npm install -D @types/node @types/bcrypt @types/passport-jwt

# Mobile
cd mobile
npm install -D @types/react @types/react-native
```

## Environment Setup

### Backend `.env`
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
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRATION=15m
REFRESH_TOKEN_EXPIRATION=7d

# Server
NODE_ENV=development
PORT=3000
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:19006

# Logging
LOG_LEVEL=info
```

### Mobile `app.json`
```json
{
  "expo": {
    "name": "FitQuest",
    "slug": "fitquest",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#667eea"
    },
    "updates": {
      "fallbackToCacheTimeout": 0
    },
    "assetBundlePatterns": [
      "**/*"
    ],
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.fitquest.app",
      "infoPlist": {
        "NSLocationWhenInUseUsageDescription": "FitQuest needs your location to track your walking and claim territory.",
        "NSLocationAlwaysAndWhenInUseUsageDescription": "FitQuest needs your location to track your walking and claim territory.",
        "NSMotionUsageDescription": "FitQuest needs access to your motion data to count your steps."
      }
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#667eea"
      },
      "package": "com.fitquest.app",
      "permissions": [
        "ACCESS_FINE_LOCATION",
        "ACCESS_COARSE_LOCATION",
        "ACCESS_BACKGROUND_LOCATION",
        "ACTIVITY_RECOGNITION"
      ]
    },
    "web": {
      "favicon": "./assets/favicon.png"
    }
  }
}
```

## Testing Installation

### 1. Test Backend
```bash
# Health check
curl http://localhost:3000/health

# Should return:
# {"status":"ok","timestamp":"...","uptime":...}
```

### 2. Test Mobile
```bash
# Start Expo
cd mobile
npm start

# Press 'i' for iOS simulator
# Press 'a' for Android emulator
# Scan QR code for physical device
```

### 3. Test API Connection
```bash
# In mobile app, check console for:
# "API connected successfully"
```

## Next Steps

1. ✅ Install all dependencies
2. ✅ Set up environment variables
3. ✅ Start Redis & PostgreSQL
4. ✅ Run backend server
5. ✅ Run mobile app
6. ✅ Test API connection
7. ✅ Start using FitQuest!

---

**All dependencies ready! Your FitQuest app is ready to run! 🏃‍♂️🗺️🏆**
