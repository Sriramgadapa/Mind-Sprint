# 🚀 FitQuest Cloud Deployment Guide

## Step 1: Setup Supabase Database (5 minutes)

### 1.1 Create Supabase Account
```
1. Visit: https://supabase.com
2. Click "Start your project"
3. Sign up with GitHub (recommended)
4. Verify email
```

### 1.2 Create New Project
```
1. Click "New Project"
2. Project Name: fitquest-prod
3. Database Password: [GENERATE STRONG PASSWORD - SAVE IT!]
4. Region: Choose closest to your users
   - US East (Ohio) for North America
   - Europe (Frankfurt) for Europe
   - Southeast Asia (Singapore) for Asia
5. Click "Create new project"
6. Wait 2-3 minutes for setup
```

### 1.3 Enable PostGIS Extension
```
1. Go to "SQL Editor" in left sidebar
2. Click "New query"
3. Paste this SQL:

CREATE EXTENSION IF NOT EXISTS postgis;

4. Click "Run" or press Ctrl+Enter
5. Should see: "Success. No rows returned"
```

### 1.4 Get Connection String
```
1. Go to "Settings" (gear icon) → "Database"
2. Scroll to "Connection string"
3. Select "URI" tab
4. Copy the connection string (looks like):

postgresql://postgres:[YOUR-PASSWORD]@db.abcdefghijklmnop.supabase.co:5432/postgres

5. SAVE THIS - you'll need it!
```

---

## Step 2: Deploy Backend to Render (10 minutes)

### 2.1 Create Render Account
```
1. Visit: https://render.com
2. Click "Get Started"
3. Sign up with GitHub
4. Authorize Render to access your repositories
```

### 2.2 Create Web Service
```
1. Click "New +" → "Web Service"
2. Connect your GitHub repository
3. Select repository: Mind-Sprint (or your repo name)
4. Configure:
   - Name: fitquest-api
   - Region: Choose same as Supabase
   - Branch: main (or master)
   - Root Directory: backend
   - Runtime: Node
   - Build Command: npm install && npm run build
   - Start Command: npm start
   - Instance Type: Free
```

### 2.3 Add Environment Variables
```
Click "Advanced" → "Add Environment Variable"

Add these variables:

1. NODE_ENV = production

2. DATABASE_URL = [YOUR SUPABASE CONNECTION STRING]
   Example: postgresql://postgres:yourpassword@db.xxx.supabase.co:5432/postgres

3. JWT_SECRET = [GENERATE RANDOM STRING]
   Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   Or use: https://www.uuidgenerator.net/

4. JWT_REFRESH_SECRET = [GENERATE DIFFERENT RANDOM STRING]
   Generate another one

5. PORT = 3000

6. API_PREFIX = /api/v1

7. CORS_ORIGIN = *
   (We'll update this after frontend deployment)

8. RATE_LIMIT_TTL = 60

9. RATE_LIMIT_MAX = 100
```

### 2.4 Deploy
```
1. Click "Create Web Service"
2. Wait 5-10 minutes for deployment
3. Watch logs for any errors
4. Once deployed, you'll get a URL like:
   https://fitquest-api.onrender.com
5. SAVE THIS URL!
```

### 2.5 Test Backend
```
1. Visit: https://fitquest-api.onrender.com/health
2. Should see: {"status":"ok","database":"connected"}
3. If you see errors, check logs in Render dashboard
```

---

## Step 3: Run Database Migrations (2 minutes)

### Option A: Using Render Shell
```
1. In Render dashboard, click your service
2. Click "Shell" tab
3. Run: npm run migration:run
4. Wait for migrations to complete
```

### Option B: Using Local Terminal
```
1. Open terminal in backend folder
2. Set DATABASE_URL:
   
   # Windows PowerShell
   $env:DATABASE_URL="postgresql://postgres:password@db.xxx.supabase.co:5432/postgres"
   npm run migration:run

   # Mac/Linux
   DATABASE_URL="postgresql://postgres:password@db.xxx.supabase.co:5432/postgres" npm run migration:run

3. Wait for migrations to complete
```

---

## Step 4: Deploy Frontend to Netlify (5 minutes)

### 4.1 Create Netlify Account
```
1. Visit: https://netlify.com
2. Click "Sign up"
3. Sign up with GitHub
4. Authorize Netlify
```

### 4.2 Update API URL in Code
```
1. Open: api-client.js
2. Find line with API_URL
3. Change to:

const API_URL = 'https://fitquest-api.onrender.com/api/v1';
const WS_URL = 'wss://fitquest-api.onrender.com';

4. Save file
5. Commit and push to GitHub:
   git add api-client.js
   git commit -m "Update API URL for production"
   git push
```

### 4.3 Deploy to Netlify
```
1. In Netlify dashboard, click "Add new site" → "Import an existing project"
2. Choose "Deploy with GitHub"
3. Select your repository
4. Configure:
   - Branch: main
   - Build command: (leave empty)
   - Publish directory: ./
   - Click "Show advanced" → "New variable"
     - Key: NODE_ENV
     - Value: production
5. Click "Deploy site"
6. Wait 1-2 minutes
7. You'll get a URL like: https://random-name-123.netlify.app
8. SAVE THIS URL!
```

### 4.4 Setup Custom Domain (Optional)
```
1. Click "Domain settings"
2. Click "Add custom domain"
3. Enter your domain (e.g., fitquest.com)
4. Follow DNS configuration instructions
```

---

## Step 5: Update CORS Settings (2 minutes)

### 5.1 Update Backend Environment Variable
```
1. Go to Render dashboard
2. Click your service → "Environment"
3. Find CORS_ORIGIN variable
4. Change value to your Netlify URL:
   https://random-name-123.netlify.app
5. Click "Save Changes"
6. Service will automatically redeploy
```

---

## Step 6: Test Everything (5 minutes)

### 6.1 Test Backend
```
1. Visit: https://fitquest-api.onrender.com/health
2. Should see: {"status":"ok"}
```

### 6.2 Test Frontend
```
1. Visit: https://random-name-123.netlify.app
2. Should redirect to login page
3. Try to register a new account
4. Check if registration works
5. Try to login
6. Test territory claiming
```

### 6.3 Verify Database
```
1. Go to Supabase dashboard
2. Click "Table Editor"
3. Check if tables exist:
   - players
   - cells
   - sessions
   - etc.
4. After registration, check if new player appears in players table
```

---

## 🎉 Deployment Complete!

### Your Production URLs:
- **Frontend:** https://[your-site].netlify.app
- **Backend:** https://fitquest-api.onrender.com
- **Database:** Supabase (managed)

### What's Working:
- ✅ User registration & login
- ✅ Territory claiming
- ✅ Database persistence
- ✅ Real-time features
- ✅ All game features

### Free Tier Limits:
- **Supabase:** 500MB database, unlimited requests
- **Render:** 750 hours/month (spins down after 15min inactivity)
- **Netlify:** 100GB bandwidth/month

---

## 🔧 Important Notes

### Render Free Tier Behavior:
```
⚠️ Your backend will "sleep" after 15 minutes of inactivity
⚠️ First request after sleep takes 30-60 seconds to wake up
⚠️ This is normal for free tier
⚠️ Upgrade to $7/month for always-on service
```

### Keep Backend Awake (Optional):
```
Use a service like UptimeRobot to ping your backend every 5 minutes:
1. Visit: https://uptimerobot.com
2. Add monitor: https://fitquest-api.onrender.com/health
3. Interval: 5 minutes
4. This keeps your backend awake 24/7
```

---

## 📱 Update Mobile App

### Update API URL in Mobile App:
```javascript
// mobile/services/api.ts
const API_URL = 'https://fitquest-api.onrender.com/api/v1';
const WS_URL = 'wss://fitquest-api.onrender.com';
```

---

## 🎯 Next Steps

1. ✅ Test all features thoroughly
2. ✅ Share app with friends for testing
3. ✅ Monitor logs in Render dashboard
4. ✅ Check database usage in Supabase
5. ✅ Setup monitoring (Sentry, Google Analytics)
6. ✅ Configure custom domain
7. ✅ Submit mobile apps to stores

---

## 🆘 Troubleshooting

### Backend not responding:
```
1. Check Render logs for errors
2. Verify environment variables are set
3. Check if service is running
4. Wait 30-60 seconds for cold start
```

### Database connection failed:
```
1. Verify DATABASE_URL is correct
2. Check Supabase is running
3. Verify PostGIS extension is enabled
4. Check migrations ran successfully
```

### Frontend can't connect to backend:
```
1. Verify API_URL in api-client.js is correct
2. Check CORS_ORIGIN in backend matches frontend URL
3. Check backend is running
4. Open browser console for errors
```

---

**Deployment complete! Your app is now live on the internet! 🚀**
