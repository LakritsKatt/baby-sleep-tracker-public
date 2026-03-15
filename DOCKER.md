# Docker Deployment Guide

## Local Development

### Start all services (database, backend, frontend):
```bash
docker-compose up -d
```

### View logs:
```bash
docker-compose logs -f
```

### Stop services:
```bash
docker-compose down
```

### Rebuild after code changes:
```bash
docker-compose up -d --build
```

### Access services:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs
- Database: localhost:5432

## Production Deployment

### Build images:
```bash
docker-compose -f docker-compose.prod.yml build
```

### Run with environment variables:
```bash
# Set required environment variables
export DATABASE_URL="postgresql+asyncpg://user:pass@host:5432/db"
export CORS_ORIGINS='["https://your-app.com"]'

# Start production services
docker-compose -f docker-compose.prod.yml up -d
```

### Environment Variables (Production):
- `DATABASE_URL` - PostgreSQL connection string (REQUIRED)
- `CORS_ORIGINS` - JSON array of allowed origins (REQUIRED)
- `TIMEZONE` - Application timezone (default: Europe/London)
- `NIGHT_START` - Night sleep start time HH:MM (default: 19:00)
- `NIGHT_END` - Night sleep end time HH:MM (default: 06:00)

## Database Migrations

### Run migrations in backend container:
```bash
docker-compose exec backend alembic upgrade head
```

### Create new migration:
```bash
docker-compose exec backend alembic revision --autogenerate -m "description"
```

## Health Checks

- Backend: http://localhost:8000/health
- Frontend: http://localhost:3000/health

## Troubleshooting

### View container logs:
```bash
docker-compose logs backend
docker-compose logs frontend
docker-compose logs db
```

### Shell into container:
```bash
docker-compose exec backend bash
docker-compose exec frontend sh
```

### Reset database:
```bash
docker-compose down -v  # WARNING: Deletes all data
docker-compose up -d
```

## Building for Different Platforms

### Build for linux/amd64 (e.g., Cloud Run):
```bash
docker buildx build --platform linux/amd64 -t baby-sleep-backend ./backend
docker buildx build --platform linux/amd64 -t baby-sleep-frontend ./frontend
```
