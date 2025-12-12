# 🚀 FitQuest Production Deployment Guide

## Quick Start (5 Minutes)

### Prerequisites
```bash
✅ Node.js 18+
✅ Docker & Docker Compose
✅ PM2 (npm install -g pm2)
✅ Git
```

### One-Command Deployment
```bash
# 1. Clone and setup
git clone <your-repo>
cd Mind-Sprint

# 2. Configure environment
cp .env.production .env
# Edit .env with your secrets

# 3. Deploy everything
chmod +x deploy.sh
./deploy.sh
```

**That's it! Your app is live!** 🎉

---

## Detailed Deployment Options

### Option 1: Docker (Recommended)

**Start everything:**
```bash
docker-compose up -d
```

**Check status:**
```bash
docker-compose ps
docker-compose logs -f backend
```

**Stop:**
```bash
docker-compose down
```

### Option 2: Manual Deployment

**Backend:**
```bash
cd backend
npm install
npm run build
npm run migration:run
pm2 start dist/main.js --name fitquest-api
```

**Frontend:**
```bash
npm run build:demo
npx serve -s dist -p 8080
```

**Mobile:**
```bash
cd mobile
npm install
npx expo start
```

### Option 3: Cloud Platforms

#### Heroku
```bash
heroku create fitquest-api
heroku addons:create heroku-postgresql:hobby-dev
heroku addons:create heroku-redis:hobby-dev
git push heroku main
```

#### Railway
```bash
railway login
railway init
railway up
```

#### Vercel (Frontend)
```bash
vercel --prod
```

#### Netlify (Frontend)
```bash
netlify deploy --prod
```

---

## Production Checklist

### Security ✅
- [ ] Change all default passwords
- [ ] Generate strong JWT secrets (min 32 chars)
- [ ] Enable HTTPS/SSL
- [ ] Configure CORS properly
- [ ] Enable rate limiting
- [ ] Setup firewall rules
- [ ] Enable database encryption
- [ ] Secure Redis with password

### Database ✅
- [ ] Run migrations: `npm run migration:run`
- [ ] Create database backups
- [ ] Setup automated backups (daily)
- [ ] Configure connection pooling
- [ ] Enable query logging
- [ ] Setup read replicas (optional)

### Monitoring ✅
- [ ] Setup Sentry for error tracking
- [ ] Configure Google Analytics
- [ ] Enable application logging
- [ ] Setup uptime monitoring (UptimeRobot)
- [ ] Configure alerts (email/SMS)
- [ ] Setup performance monitoring

### Performance ✅
- [ ] Enable Redis caching
- [ ] Configure CDN (Cloudflare)
- [ ] Optimize images
- [ ] Enable gzip compression
- [ ] Setup load balancing
- [ ] Configure auto-scaling

### Mobile Apps ✅
- [ ] Build iOS app: `cd mobile && npx expo build:ios`
- [ ] Build Android app: `cd mobile && npx expo build:android`
- [ ] Submit to App Store
- [ ] Submit to Google Play
- [ ] Configure deep linking
- [ ] Setup push notifications

---

## Environment Configuration

### Required Secrets

**Generate JWT Secrets:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Database Password:**
```bash
openssl rand -base64 32
```

**Session Secret:**
```bash
openssl rand -base64 24
```

### External Services

1. **OpenWeatherMap** (for weather features)
   - Sign up: https://openweathermap.org/api
   - Get API key
   - Add to `.env`: `OPENWEATHER_API_KEY=xxx`

2. **Mapbox** (for maps)
   - Sign up: https://www.mapbox.com/
   - Get access token
   - Add to `.env`: `MAPBOX_ACCESS_TOKEN=xxx`

3. **Stripe** (for payments)
   - Sign up: https://stripe.com/
   - Get secret key
   - Add to `.env`: `STRIPE_SECRET_KEY=xxx`

4. **Firebase** (for push notifications)
   - Create project: https://console.firebase.google.com/
   - Download service account key
   - Add to `.env`: `FCM_SERVER_KEY=xxx`

---

## Scaling Guide

### Horizontal Scaling

**Add more backend instances:**
```bash
docker-compose up -d --scale backend=3
```

**Load balancer (Nginx):**
```nginx
upstream backend {
    server backend:3000;
    server backend:3001;
    server backend:3002;
}
```

### Database Scaling

**Read replicas:**
```yaml
postgres-replica:
  image: postgis/postgis:15-3.3
  environment:
    POSTGRES_MASTER_SERVICE_HOST: postgres
```

**Connection pooling:**
```typescript
// backend/src/app.module.ts
TypeOrmModule.forRoot({
  extra: {
    max: 20, // max connections
    min: 5,  // min connections
  }
})
```

### Caching Strategy

**Redis caching layers:**
```typescript
// 1. API response caching (5 min)
@CacheKey('leaderboard')
@CacheTTL(300)

// 2. Database query caching (1 min)
@CacheKey('player-stats')
@CacheTTL(60)

// 3. Session caching (24 hours)
@CacheKey('session')
@CacheTTL(86400)
```

---

## Monitoring & Alerts

### Health Checks

**Backend health endpoint:**
```bash
curl http://localhost:3000/health
```

**Response:**
```json
{
  "status": "ok",
  "database": "connected",
  "redis": "connected",
  "uptime": 3600
}
```

### Logging

**View logs:**
```bash
# Docker
docker-compose logs -f backend

# PM2
pm2 logs fitquest-api

# File
tail -f logs/app.log
```

### Metrics

**Key metrics to track:**
- API response time (<200ms)
- Database query time (<50ms)
- Cache hit rate (>80%)
- Error rate (<1%)
- Active users
- Requests per second

---

## Troubleshooting

### Common Issues

**1. Database connection failed**
```bash
# Check if PostgreSQL is running
docker-compose ps postgres

# Check logs
docker-compose logs postgres

# Restart
docker-compose restart postgres
```

**2. Redis connection failed**
```bash
# Check Redis
docker-compose ps redis

# Test connection
redis-cli ping
```

**3. Migration errors**
```bash
# Revert last migration
npm run migration:revert

# Run again
npm run migration:run
```

**4. Port already in use**
```bash
# Find process
lsof -i :3000

# Kill process
kill -9 <PID>
```

---

## Backup & Recovery

### Database Backup

**Manual backup:**
```bash
docker exec fitquest-db pg_dump -U fitquest fitquest > backup.sql
```

**Automated daily backups:**
```bash
# Add to crontab
0 2 * * * docker exec fitquest-db pg_dump -U fitquest fitquest > /backups/$(date +\%Y\%m\%d).sql
```

**Restore:**
```bash
docker exec -i fitquest-db psql -U fitquest fitquest < backup.sql
```

### Redis Backup

**Save snapshot:**
```bash
docker exec fitquest-redis redis-cli SAVE
```

---

## Performance Optimization

### Database Indexes

```sql
-- Add indexes for common queries
CREATE INDEX idx_cells_owner ON cells(owner_id);
CREATE INDEX idx_cells_h3 ON cells(h3_index);
CREATE INDEX idx_players_username ON players(username);
CREATE INDEX idx_sessions_player ON sessions(player_id);
```

### Query Optimization

```typescript
// Use select to limit fields
const players = await this.playerRepo.find({
  select: ['id', 'username', 'totalXP'],
  where: { active: true }
});

// Use pagination
const [players, total] = await this.playerRepo.findAndCount({
  take: 20,
  skip: page * 20
});
```

### Caching Strategy

```typescript
// Cache expensive queries
@Cacheable('leaderboard', 300) // 5 min
async getLeaderboard() {
  return await this.playerRepo.find({
    order: { totalXP: 'DESC' },
    take: 100
  });
}
```

---

## Security Best Practices

### API Security

1. **Rate Limiting**
```typescript
@UseGuards(ThrottlerGuard)
@Throttle(10, 60) // 10 requests per minute
```

2. **Input Validation**
```typescript
@IsString()
@MinLength(3)
@MaxLength(20)
username: string;
```

3. **SQL Injection Prevention**
```typescript
// ✅ Good - parameterized query
await this.playerRepo.findOne({ where: { username } });

// ❌ Bad - string concatenation
await this.playerRepo.query(`SELECT * FROM players WHERE username = '${username}'`);
```

### HTTPS Configuration

**Nginx SSL:**
```nginx
server {
    listen 443 ssl http2;
    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;
}
```

**Let's Encrypt:**
```bash
certbot --nginx -d fitquest.com -d www.fitquest.com
```

---

## Mobile App Deployment

### iOS App Store

1. **Build:**
```bash
cd mobile
eas build --platform ios
```

2. **Submit:**
```bash
eas submit --platform ios
```

3. **Requirements:**
- Apple Developer Account ($99/year)
- App Store Connect setup
- Privacy policy URL
- App screenshots (5.5", 6.5")

### Google Play Store

1. **Build:**
```bash
cd mobile
eas build --platform android
```

2. **Submit:**
```bash
eas submit --platform android
```

3. **Requirements:**
- Google Play Developer Account ($25 one-time)
- Play Console setup
- Privacy policy URL
- Feature graphic (1024x500)

---

## Cost Estimation

### Hosting (Monthly)

**Small Scale (1K users):**
- Backend: $10 (Railway/Render)
- Database: $7 (Heroku Postgres)
- Redis: $3 (Heroku Redis)
- Frontend: $0 (Netlify free tier)
- **Total: ~$20/month**

**Medium Scale (10K users):**
- Backend: $50 (3 instances)
- Database: $50 (Standard tier)
- Redis: $15 (Standard tier)
- CDN: $10 (Cloudflare)
- **Total: ~$125/month**

**Large Scale (100K users):**
- Backend: $200 (Auto-scaling)
- Database: $200 (High performance)
- Redis: $50 (Cluster)
- CDN: $50
- Monitoring: $50
- **Total: ~$550/month**

### External Services

- OpenWeatherMap: $0 (free tier)
- Mapbox: $0 (free 50K requests)
- Stripe: 2.9% + $0.30 per transaction
- Firebase: $0 (free tier)
- Sentry: $0 (free tier)

---

## Support & Maintenance

### Regular Tasks

**Daily:**
- [ ] Check error logs
- [ ] Monitor performance metrics
- [ ] Review user feedback

**Weekly:**
- [ ] Database backup verification
- [ ] Security updates
- [ ] Performance optimization

**Monthly:**
- [ ] Dependency updates
- [ ] Security audit
- [ ] Cost optimization
- [ ] Feature planning

---

## Next Steps

1. ✅ Deploy to production
2. ✅ Configure monitoring
3. ✅ Submit mobile apps
4. ✅ Setup analytics
5. ✅ Enable backups
6. ✅ Configure alerts
7. ✅ Launch marketing
8. ✅ Gather feedback
9. ✅ Iterate features
10. ✅ Scale as needed

---

**Need Help?**
- 📧 Email: support@fitquest.com
- 💬 Discord: discord.gg/fitquest
- 📚 Docs: docs.fitquest.com
- 🐛 Issues: github.com/fitquest/issues

**Good luck with your launch! 🚀**
