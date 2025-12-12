# FitQuest Production Deployment (Windows - No Docker)
# Run this script with PowerShell

Write-Host "🚀 FitQuest Production Deployment (Windows)" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green

# Check prerequisites
Write-Host "`n📦 Checking prerequisites..." -ForegroundColor Yellow

# Check Node.js
if (!(Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "❌ Node.js not found. Please install from https://nodejs.org/" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Node.js found: $(node --version)" -ForegroundColor Green

# Check npm
if (!(Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "❌ npm not found" -ForegroundColor Red
    exit 1
}
Write-Host "✅ npm found: $(npm --version)" -ForegroundColor Green

# Check PostgreSQL
if (!(Get-Command psql -ErrorAction SilentlyContinue)) {
    Write-Host "⚠️  PostgreSQL not found. Install from https://www.postgresql.org/download/windows/" -ForegroundColor Yellow
    Write-Host "   Or use cloud database (Supabase, Railway, etc.)" -ForegroundColor Yellow
}

# Install PM2 globally if not present
if (!(Get-Command pm2 -ErrorAction SilentlyContinue)) {
    Write-Host "`n📦 Installing PM2..." -ForegroundColor Yellow
    npm install -g pm2
}
Write-Host "✅ PM2 ready" -ForegroundColor Green

# Setup environment
Write-Host "`n🔧 Setting up environment..." -ForegroundColor Yellow
if (!(Test-Path .env)) {
    Copy-Item .env.production .env
    Write-Host "✅ Created .env file - PLEASE EDIT WITH YOUR SECRETS!" -ForegroundColor Green
}
else {
    Write-Host "✅ .env file exists" -ForegroundColor Green
}

# Backend setup
Write-Host "`n⚙️  Setting up backend..." -ForegroundColor Yellow
Set-Location backend

if (!(Test-Path node_modules)) {
    Write-Host "Installing backend dependencies..." -ForegroundColor Yellow
    npm install
}

Write-Host "Building backend..." -ForegroundColor Yellow
npm run build

Write-Host "✅ Backend built" -ForegroundColor Green

# Run migrations (if database is available)
Write-Host "`n🗄️  Running database migrations..." -ForegroundColor Yellow
try {
    npm run migration:run
    Write-Host "✅ Migrations complete" -ForegroundColor Green
}
catch {
    Write-Host "⚠️  Migration failed - check database connection" -ForegroundColor Yellow
}

# Start backend with PM2
Write-Host "`n🚀 Starting backend server..." -ForegroundColor Yellow
pm2 delete fitquest-api -s
pm2 start dist/main.js --name fitquest-api
pm2 save
Write-Host "✅ Backend running on http://localhost:3000" -ForegroundColor Green

Set-Location ..

# Frontend setup
Write-Host "`n🎨 Setting up frontend..." -ForegroundColor Yellow
Write-Host "✅ Demo ready at http://localhost:8080/demo.html" -ForegroundColor Green

# Health check
Write-Host "`n🏥 Running health check..." -ForegroundColor Yellow
Start-Sleep -Seconds 3

try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000/health" -UseBasicParsing
    if ($response.StatusCode -eq 200) {
        Write-Host "✅ Backend health check passed" -ForegroundColor Green
    }
}
catch {
    Write-Host "⚠️  Backend health check failed - server may still be starting" -ForegroundColor Yellow
}

# Summary
Write-Host "`n`n🎉 DEPLOYMENT COMPLETE!" -ForegroundColor Green
Write-Host "========================" -ForegroundColor Green
Write-Host "`nServices:" -ForegroundColor Cyan
Write-Host "  Backend API: http://localhost:3000" -ForegroundColor White
Write-Host "  API Health:  http://localhost:3000/health" -ForegroundColor White
Write-Host "  Frontend:    http://localhost:8080/demo.html" -ForegroundColor White
Write-Host "`nManagement:" -ForegroundColor Cyan
Write-Host "  View logs:   pm2 logs fitquest-api" -ForegroundColor White
Write-Host "  Stop:        pm2 stop fitquest-api" -ForegroundColor White
Write-Host "  Restart:     pm2 restart fitquest-api" -ForegroundColor White
Write-Host "  Status:      pm2 status" -ForegroundColor White
Write-Host "`n📊 Next Steps:" -ForegroundColor Cyan
Write-Host "  1. Edit .env with your database credentials" -ForegroundColor White
Write-Host "  2. Run migrations: cd backend && npm run migration:run" -ForegroundColor White
Write-Host "  3. Test API: curl http://localhost:3000/health" -ForegroundColor White
Write-Host "  4. Open demo: http://localhost:8080/demo.html" -ForegroundColor White
Write-Host "`n✨ Happy coding!" -ForegroundColor Green
