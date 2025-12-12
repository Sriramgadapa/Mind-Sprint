# 🚀 Quick Start Guide - Production Deployment

## ⚡ Fastest Way to Deploy (5 Minutes)

### Prerequisites
```powershell
# Check if you have Node.js
node --version  # Should be 18+

# Check if you have npm
npm --version

# Check if you have PostgreSQL (optional - can use cloud DB)
psql --version
```

### One-Command Deployment

**Option 1: PowerShell (Windows)**
```powershell
.\deploy.ps1
```

**Option 2: Bash (Mac/Linux)**
```bash
chmod +x deploy.sh
./deploy.sh
```

**Option 3: Manual**
```powershell
# Install PM2
npm install -g pm2

# Setup
npm install
cd backend && npm install && npm run build && cd ..

# Start
pm2 start ecosystem.config.js
pm2 save
```

---

## 🎯 What Gets Deployed

### Backend API (Port 3000)
- ✅ NestJS server
- ✅ PostgreSQL database
- ✅ Redis caching
- ✅ JWT authentication
- ✅ WebSocket support

### Frontend (Port 8080)
- ✅ Web demo
- ✅ All features working
- ✅ API integration ready

---

## 📊 Verify Deployment

### Check Backend
```powershell
# Health check
curl http://localhost:3000/health

# Should return: {"status":"ok"}
```

### Check Frontend
```powershell
# Open in browser
start http://localhost:8080/demo.html
```

### Check PM2 Status
```powershell
pm2 status
pm2 logs
```

---

## 🔧 Common Issues

### Issue: "PostgreSQL not found"
**Solution:**
1. Install PostgreSQL: https://www.postgresql.org/download/
2. OR use cloud database (Supabase, Railway, Neon)
3. Update `.env` with database URL

### Issue: "Port 3000 already in use"
**Solution:**
```powershell
# Find process
netstat -ano | findstr :3000

# Kill process
taskkill /PID <PID> /F

# Or change port in .env
```

### Issue: "npm install fails"
**Solution:**
```powershell
# Clear cache
npm cache clean --force

# Delete node_modules
rm -r node_modules

# Reinstall
npm install
```

---

## 🗄️ Database Setup

### Option 1: Local PostgreSQL
```powershell
# Create database
psql -U postgres
CREATE DATABASE fitquest;
\c fitquest
CREATE EXTENSION postgis;
\q

# Update .env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_NAME=fitquest

# Run migrations
cd backend
npm run migration:run
```

### Option 2: Cloud Database (Recommended)

**Supabase (Free):**
1. Go to https://supabase.com
2. Create project
3. Get connection string
4. Update `.env`:
```
DATABASE_URL=postgresql://postgres:[password]@db.[project].supabase.co:5432/postgres
```

**Railway (Free):**
1. Go to https://railway.app
2. Create PostgreSQL service
3. Copy connection URL
4. Update `.env`

---

## 🚀 Production Deployment

### Deploy to Cloud

**Heroku:**
```bash
heroku create fitquest-api
heroku addons:create heroku-postgresql:hobby-dev
git push heroku main
```

**Railway:**
```bash
railway login
railway init
railway up
```

**Render:**
1. Connect GitHub repo
2. Select "Web Service"
3. Build command: `npm install && npm run build`
4. Start command: `npm start`

---

## 📱 Mobile App

### Build & Deploy

**iOS:**
```bash
cd mobile
eas build --platform ios
eas submit --platform ios
```

**Android:**
```bash
cd mobile
eas build --platform android
eas submit --platform android
```

---

## 🎯 Next Steps

1. ✅ Deploy backend
2. ✅ Setup database
3. ✅ Test API endpoints
4. ✅ Deploy frontend
5. ✅ Submit mobile apps
6. ✅ Setup monitoring
7. ✅ Configure domain
8. ✅ Enable SSL
9. ✅ Launch! 🎉

---

## 💡 Tips

- Use PM2 for process management
- Enable Redis for caching
- Setup automated backups
- Monitor with Sentry
- Use CDN for static files
- Enable rate limiting
- Setup SSL certificates

---

## 📞 Need Help?

- 📚 Full Guide: `PRODUCTION_DEPLOY.md`
- 🐛 Issues: GitHub Issues
- 💬 Discord: discord.gg/fitquest
- 📧 Email: support@fitquest.com

---

**Ready to launch! 🚀**
