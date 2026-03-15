# Baby Sleep Tracker

A full-stack web application for tracking baby sleep sessions, built with FastAPI (Python) and React (TypeScript).

## Features

- **Multi-child support** - Track sleep for multiple children
- **Quick logging** - Fast session start/stop with one tap
- **Manual entries** - Add past sleep sessions with detailed information
- **Sleep statistics** - View daily and weekly sleep summaries
- **Mood tracking** - Record how baby felt after sleep
- **Customizable night window** - Configure what times count as "night sleep"
- **Responsive design** - Works on mobile and desktop

## Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **SQLAlchemy** - Async ORM
- **PostgreSQL** - Database
- **Alembic** - Database migrations
- **Pydantic** - Data validation

### Frontend
- **React 19** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **TanStack Query** - Server state management
- **React Router** - Navigation
- **Vitest** - Testing

### Infrastructure
- **Docker** - Containerization
- **Terraform** - Infrastructure as Code
- **Google Cloud Run** - Serverless deployment (optional)
- **Cloud SQL** - Managed PostgreSQL (optional)

## Getting Started

### Prerequisites

- **Docker & Docker Compose** (recommended for local development)
- OR: Python 3.11+, Node.js 18+, and PostgreSQL 15+

### Local Development (Docker)

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/baby-sleep-tracker.git
   cd baby-sleep-tracker
   ```

2. Start the services:
   ```bash
   docker-compose up
   ```

3. Access the application:
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:8000
   - API Docs: http://localhost:8000/docs

### Local Development (Without Docker)

#### Backend Setup

1. Navigate to backend directory:
   ```bash
   cd backend
   ```

2. Install Poetry (if not installed):
   ```bash
   curl -sSL https://install.python-poetry.org | python3 -
   ```

3. Install dependencies:
   ```bash
   poetry install
   ```

4. Set up PostgreSQL and create a database:
   ```bash
   createdb sleepdb
   ```

5. Configure environment (create `.env` file):
   ```env
   DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/sleepdb
   CORS_ORIGINS=["http://localhost:5173"]
   ENVIRONMENT=development
   ```

6. Run migrations:
   ```bash
   poetry run alembic upgrade head
   ```

7. Start the backend:
   ```bash
   poetry run uvicorn app.main:app --reload
   ```

#### Frontend Setup

1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

## Testing

### Backend Tests
```bash
cd backend
poetry run pytest
```

### Frontend Tests
```bash
cd frontend
npm test              # Run tests once
npm run test:watch    # Watch mode
npm run test:ui       # UI mode
npm run test:ci       # With coverage
```

## Deployment

### Docker Production

Use the production Docker Compose file:
```bash
docker-compose -f docker-compose.prod.yml up -d
```

### Google Cloud Platform

The `infra/` directory contains Terraform configurations for deploying to GCP:

1. Update `deploy.sh` with your GCP project ID and region
2. Create a `terraform.tfvars` file in `infra/` with required variables
3. Run the deployment script:
   ```bash
   ./deploy.sh
   ```

See [DOCKER.md](DOCKER.md) for more details on Docker deployment.

## Configuration

### Environment Variables

#### Backend
- `DATABASE_URL` - PostgreSQL connection string
- `CORS_ORIGINS` - Allowed origins for CORS (JSON array)
- `TIMEZONE` - Application timezone (default: "Europe/London")
- `NIGHT_START` - Night window start time in HH:MM format (default: "19:00")
- `NIGHT_END` - Night window end time in HH:MM format (default: "06:00")
- `ENVIRONMENT` - "development" or "production"
- `DEBUG` - Enable debug mode (default: false)

#### Frontend
Configure backend proxy in `frontend/vite.config.ts` for local development.

## Project Structure

```
.
├── backend/              # FastAPI backend
│   ├── app/
│   │   ├── main.py      # Application entry point
│   │   ├── models.py    # Database models
│   │   ├── schemas.py   # Pydantic schemas
│   │   ├── db.py        # Database connection
│   │   ├── settings.py  # Configuration
│   │   └── routers/     # API endpoints
│   └── migrations/      # Alembic migrations
├── frontend/            # React frontend
│   └── src/
│       ├── components/  # React components
│       ├── pages/       # Page components
│       ├── queries/     # TanStack Query hooks
│       └── state/       # Global state
├── infra/               # Terraform infrastructure
└── docker-compose.yml   # Local development setup
```

## API Documentation

Once the backend is running, visit http://localhost:8000/docs for interactive API documentation.

## License

See [LICENSE](LICENSE) file for details.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
