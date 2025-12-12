---
description: Complete development and deployment workflow for Mind Sprint
---

# Mind Sprint - Development Workflow

## 🚀 Initial Setup

### 1. Clone and Install
```bash
# Clone repository
git clone <repository-url>
cd Mind-Sprint(Squad-0)

# Run automated setup
# Windows:
.\setup.ps1

# Mac/Linux:
chmod +x setup.sh && ./setup.sh
```

### 2. Database Setup
```bash
# Install PostgreSQL 15+ with PostGIS
# Windows: https://www.postgresql.org/download/windows/
# Mac: brew install postgresql postgis
# Linux: sudo apt-get install postgresql-15 postgresql-15-postgis-3

# Create database
psql -U postgres
CREATE DATABASE mindsprint;
\c mindsprint
CREATE EXTENSION postgis;
\q
```

### 3. Environment Configuration
```bash
cd backend
cp .env.example .env
# Edit .env with your configuration:
# - DATABASE_PASSWORD
# - JWT_SECRET
# - CORS_ORIGIN
```

---

## 💻 Development Workflow

### Backend Development

```bash
cd backend

# Install dependencies
npm install

# Start development server (hot reload)
npm run start:dev

# Run in debug mode
npm run start:debug

# Run tests
npm run test

# Run tests with coverage
npm run test:cov

# Lint code
npm run lint

# Format code
npm run format
```

**Backend runs on:** `http://localhost:3000`

### Mobile Development

```bash
cd mobile

# Install dependencies
npm install

# iOS Development
cd ios && pod install && cd ..
npx react-native run-ios

# Android Development
npx react-native run-android

# Start Metro bundler
npm start

# Clear cache
npx react-native start --reset-cache
```

### Web Demo Testing

```bash
# 1. Start backend
cd backend && npm run start:dev

# 2. Open web demo
# Simply open mobile/web-demo.html in browser
# Allow location access when prompted
```

---

## 🧪 Testing Workflow

### 1. Unit Testing
```bash
# Backend
cd backend
npm run test

# Mobile
cd mobile
npm test
```

### 2. Integration Testing
```bash
# Test API endpoints
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"test123"}'

# Test location submission
curl -X POST http://localhost:3000/api/v1/locations \
  -H "Content-Type: application/json" \
  -d '{
    "player_id": "USER_ID",
    "device_id": "test-device",
    "points": [
      {"lat": 37.7749, "lon": -122.4194, "timestamp": "2025-12-11T10:00:00Z", "accuracy": 10, "speed": 1.5, "steps": 0}
    ]
  }'
```

### 3. E2E Testing
```bash
# Mobile E2E with Detox
cd mobile
npm run e2e:ios
npm run e2e:android
```

---

## 📊 Monitoring Workflow

### Development Monitoring

```bash
# Watch backend logs
cd backend
npm run start:dev
# Logs appear in terminal

# Watch mobile logs
# iOS
npx react-native log-ios

# Android
npx react-native log-android
```

### Database Monitoring

```bash
# Connect to database
psql -U postgres -d mindsprint

# Check tables
\dt

# View players
SELECT * FROM players LIMIT 10;

# View cells
SELECT * FROM cells WHERE status = 'active' LIMIT 10;

# Check leaderboard
SELECT username, total_area_m2, total_cells_owned 
FROM players 
ORDER BY total_area_m2 DESC 
LIMIT 10;
```

---

## 🔄 Git Workflow

### Feature Development
```bash
# Create feature branch
git checkout -b feature/achievement-system

# Make changes
git add .
git commit -m "feat: add achievement system with 12 achievements"

# Push to remote
git push origin feature/achievement-system

# Create pull request
```

### Commit Message Convention
```
feat: new feature
fix: bug fix
docs: documentation
style: formatting
refactor: code restructuring
test: adding tests
chore: maintenance
```

---

## 🚢 Deployment Workflow

### 1. Build for Production

**Backend:**
```bash
cd backend
npm run build
npm run start:prod
```

**Mobile:**
```bash
cd mobile

# iOS
cd ios
xcodebuild -workspace MindSprint.xcworkspace \
  -scheme MindSprint \
  -configuration Release

# Android
cd android
./gradlew assembleRelease
```

### 2. Deploy Backend (AWS Example)

```bash
# Install AWS CLI
# Configure credentials
aws configure

# Deploy to EC2
scp -r dist/* user@ec2-instance:/var/www/mindsprint

# Or use Docker
docker build -t mindsprint-backend .
docker push your-registry/mindsprint-backend
```

### 3. Deploy Mobile

**iOS (App Store):**
```bash
# Archive in Xcode
# Upload to App Store Connect
# Submit for review
```

**Android (Play Store):**
```bash
cd android
./gradlew bundleRelease
# Upload .aab to Play Console
```

---

## 🐛 Debugging Workflow

### Backend Debugging

```bash
# Start in debug mode
npm run start:debug

# Attach debugger (VS Code)
# Use launch.json configuration
```

### Mobile Debugging

```bash
# React Native Debugger
# Install: https://github.com/jhen0409/react-native-debugger

# Enable debugging
# Shake device → Enable Remote JS Debugging

# Chrome DevTools
# Open: chrome://inspect
```

### Common Issues

**Backend won't start:**
```bash
# Check PostgreSQL
pg_isready

# Check port 3000
lsof -i :3000

# Clear node_modules
rm -rf node_modules package-lock.json
npm install
```

**Mobile build fails:**
```bash
# iOS
cd ios && pod install && cd ..
npx react-native run-ios --clean

# Android
cd android && ./gradlew clean && cd ..
npx react-native run-android
```

---

## 📈 Performance Optimization Workflow

### 1. Backend Optimization
```bash
# Analyze bundle size
npm run build
du -sh dist/*

# Profile with clinic
npm install -g clinic
clinic doctor -- node dist/main.js
```

### 2. Database Optimization
```sql
-- Add indexes
CREATE INDEX idx_cells_owner_status ON cells(owner_id, status);
CREATE INDEX idx_location_player_time ON location_submissions(player_id, submitted_at);

-- Analyze queries
EXPLAIN ANALYZE SELECT * FROM cells WHERE owner_id = 'xxx';
```

### 3. Mobile Optimization
```bash
# Analyze bundle
npx react-native bundle \
  --platform ios \
  --dev false \
  --entry-file index.js \
  --bundle-output main.jsbundle

# Profile with Flipper
# Install: https://fbflipper.com/
```

---

## 🔐 Security Workflow

### 1. Dependency Audit
```bash
# Backend
cd backend
npm audit
npm audit fix

# Mobile
cd mobile
npm audit
npm audit fix
```

### 2. Environment Variables
```bash
# Never commit .env files
# Use .env.example as template
# Rotate secrets regularly
```

### 3. Code Scanning
```bash
# Install ESLint security plugin
npm install --save-dev eslint-plugin-security

# Run security scan
npm run lint
```

---

## 📚 Documentation Workflow

### Update Documentation
```bash
# After adding features
# Update:
# - README.md
# - API documentation
# - UI documentation
# - CHANGELOG.md
```

### Generate API Docs
```bash
# Using Swagger/OpenAPI
npm install @nestjs/swagger
# Add decorators to controllers
# Access at http://localhost:3000/api
```

---

## 🎯 Release Workflow

### 1. Version Bump
```bash
# Update version in package.json
npm version patch  # 1.0.0 → 1.0.1
npm version minor  # 1.0.0 → 1.1.0
npm version major  # 1.0.0 → 2.0.0
```

### 2. Create Release
```bash
# Tag release
git tag -a v1.0.0 -m "Release v1.0.0"
git push origin v1.0.0

# Create GitHub release
# Add changelog
# Attach binaries
```

### 3. Deploy
```bash
# Deploy backend
npm run build
npm run start:prod

# Submit mobile apps
# iOS: App Store Connect
# Android: Play Console
```

---

## 🔄 Continuous Integration

### GitHub Actions Example
```yaml
name: CI/CD

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm install
      - run: npm test
      - run: npm run build
```

---

## 📞 Support Workflow

### Issue Reporting
1. Check existing issues
2. Create detailed bug report
3. Include logs and screenshots
4. Tag appropriately

### Feature Requests
1. Describe use case
2. Explain expected behavior
3. Provide mockups if UI-related
4. Discuss implementation

---

**For detailed setup instructions, see [QUICKSTART.md](../QUICKSTART.md)**
**For UI documentation, see [UI_DOCUMENTATION.md](./UI_DOCUMENTATION.md)**
