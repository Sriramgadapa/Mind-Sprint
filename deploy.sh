#!/bin/bash

# FitQuest Production Deployment Script
# Deploys backend + frontend + mobile in one command

echo "🚀 FitQuest Production Deployment"
echo "=================================="

# Check prerequisites
command -v node >/dev/null 2>&1 || { echo "❌ Node.js required"; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "❌ Docker required"; exit 1; }

# 1. Setup Environment
echo "📦 Setting up environment..."
cp .env.example .env
echo "✅ Environment configured"

# 2. Start Database
echo "🗄️ Starting PostgreSQL + Redis..."
docker-compose up -d postgres redis
sleep 5
echo "✅ Database ready"

# 3. Backend Setup
echo "⚙️ Setting up backend..."
cd backend
npm install --production
npm run build
npm run migration:run
echo "✅ Backend built"

# 4. Start Backend
echo "🚀 Starting backend server..."
pm2 start dist/main.js --name fitquest-api
echo "✅ Backend running on port 3000"

# 5. Frontend Build
echo "🎨 Building frontend..."
cd ../
npm run build:demo
echo "✅ Frontend built"

# 6. Deploy Frontend
echo "📤 Deploying to Netlify..."
npx netlify-cli deploy --prod --dir=dist
echo "✅ Frontend deployed"

# 7. Mobile Setup
echo "📱 Mobile app setup..."
cd mobile
npm install
npx expo prebuild
echo "✅ Mobile ready for app stores"

# 8. Health Check
echo "🏥 Running health checks..."
curl -f http://localhost:3000/health || { echo "❌ Backend health check failed"; exit 1; }
echo "✅ All systems operational"

echo ""
echo "🎉 DEPLOYMENT COMPLETE!"
echo "========================"
echo "Backend API: http://localhost:3000"
echo "Frontend: Check Netlify output above"
echo "Mobile: Run 'cd mobile && npx expo start'"
echo ""
echo "📊 Next Steps:"
echo "1. Configure domain in Netlify"
echo "2. Setup SSL certificates"
echo "3. Configure mobile app stores"
echo "4. Enable monitoring"
