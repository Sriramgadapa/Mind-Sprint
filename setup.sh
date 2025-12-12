#!/bin/bash

echo "🚀 Mind Sprint - Complete Setup Script"
echo "========================================"
echo ""

# Colors
GREEN='\033[0.32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Backend Setup
echo -e "${BLUE}📦 Step 1: Installing Backend Dependencies...${NC}"
cd backend
npm install
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Backend npm install failed${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Backend dependencies installed${NC}"
echo ""

# Database Setup
echo -e "${BLUE}🗄️  Step 2: Setting up PostgreSQL Database...${NC}"
echo "Creating database 'mindsprint'..."

# Check if PostgreSQL is installed
if command -v psql &> /dev/null; then
    # Create database
    psql -U postgres -c "CREATE DATABASE mindsprint;" 2>/dev/null || echo "Database may already exist"
    psql -U postgres -d mindsprint -c "CREATE EXTENSION IF NOT EXISTS postgis;"
    
    echo -e "${GREEN}✅ Database setup complete${NC}"
else
    echo -e "${RED}⚠️  PostgreSQL not found. Please install PostgreSQL 15+ with PostGIS${NC}"
    echo "   Windows: https://www.postgresql.org/download/windows/"
    echo "   Mac: brew install postgresql postgis"
    echo "   Linux: sudo apt-get install postgresql-15 postgresql-15-postgis-3"
fi
echo ""

# Environment Configuration
echo -e "${BLUE}⚙️  Step 3: Configuring Environment...${NC}"
if [ ! -f .env ]; then
    cp .env.example .env
    echo -e "${GREEN}✅ Created .env file${NC}"
    echo -e "${BLUE}📝 Please edit .env and set your database password${NC}"
else
    echo -e "${GREEN}✅ .env file already exists${NC}"
fi
echo ""

# Mobile Setup (optional)
echo -e "${BLUE}📱 Step 4: Installing Mobile Dependencies (optional)...${NC}"
read -p "Install mobile app dependencies? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    cd ../mobile
    npm install
    echo -e "${GREEN}✅ Mobile dependencies installed${NC}"
else
    echo -e "${BLUE}⏭️  Skipping mobile setup${NC}"
fi
cd ..

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}✅ Setup Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "Next steps:"
echo "1. Edit backend/.env with your database credentials"
echo "2. Start backend: cd backend && npm run start:dev"
echo "3. Open web demo: mobile/web-demo.html"
echo ""
echo "Full documentation: QUICKSTART.md"
