# Mind Sprint Backend

NestJS backend for GPS territory conquest game.

## Setup

1. **Install dependencies:**
```bash
npm install
```

2. **Set up PostgreSQL with PostGIS:**
```bash
# Install PostgreSQL 15+
# Enable PostGIS extension
CREATE EXTENSION postgis;
```

3. **Configure environment:**
```bash
cp .env.example .env
# Edit .env with your database credentials
```

4. **Run migrations (auto-sync in dev):**
```bash
npm run start:dev
```

## API Endpoints

### Location Submission
```
POST /api/v1/locations
```

### Territory Management
```
GET /api/v1/territories/user/:userId
GET /api/v1/territories/area?minLat=...&minLon=...&maxLat=...&maxLon=...
GET /api/v1/territories/stats/:userId
```

## Architecture

- **Entities:** Player, Cell, LocationSubmission, TerritoryHistory
- **Services:** LocationService, TerritoryService, DefenseService
- **Controllers:** LocationController, TerritoryController
- **Cron Jobs:** Hourly defense check

## Development

```bash
npm run start:dev    # Development with hot reload
npm run build        # Production build
npm run start:prod   # Production mode
```
