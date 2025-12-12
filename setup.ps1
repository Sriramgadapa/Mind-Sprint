# Mind Sprint - Complete Setup Script for Windows
# Run with: .\setup.ps1

Write-Host "🚀 Mind Sprint - Complete Setup Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Backend Setup
Write-Host "📦 Step 1: Installing Backend Dependencies..." -ForegroundColor Blue
Set-Location backend
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Backend npm install failed" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Backend dependencies installed" -ForegroundColor Green
Write-Host ""

# Database Setup
Write-Host "🗄️  Step 2: Database Setup Instructions" -ForegroundColor Blue
Write-Host "Please ensure PostgreSQL 15+ with PostGIS is installed:" -ForegroundColor Yellow
Write-Host "  1. Download from: https://www.postgresql.org/download/windows/" -ForegroundColor Yellow
Write-Host "  2. Run these commands in psql:" -ForegroundColor Yellow
Write-Host "     CREATE DATABASE mindsprint;" -ForegroundColor Cyan
Write-Host "     \c mindsprint" -ForegroundColor Cyan
Write-Host "     CREATE EXTENSION postgis;" -ForegroundColor Cyan
Write-Host ""

# Environment Configuration
Write-Host "⚙️  Step 3: Configuring Environment..." -ForegroundColor Blue
if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
    Write-Host "✅ Created .env file" -ForegroundColor Green
    Write-Host "📝 Please edit .env and set your database password" -ForegroundColor Blue
} else {
    Write-Host "✅ .env file already exists" -ForegroundColor Green
}
Write-Host ""

# Mobile Setup (optional)
Write-Host "📱 Step 4: Mobile Dependencies (optional)" -ForegroundColor Blue
$response = Read-Host "Install mobile app dependencies? (y/n)"
if ($response -eq 'y' -or $response -eq 'Y') {
    Set-Location ../mobile
    npm install
    Write-Host "✅ Mobile dependencies installed" -ForegroundColor Green
} else {
    Write-Host "⏭️  Skipping mobile setup" -ForegroundColor Blue
}
Set-Location ..

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "✅ Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:"
Write-Host "1. Edit backend\.env with your database credentials"
Write-Host "2. Start backend: cd backend; npm run start:dev"
Write-Host "3. Open web demo: mobile\web-demo.html"
Write-Host ""
Write-Host "Full documentation: QUICKSTART.md"
