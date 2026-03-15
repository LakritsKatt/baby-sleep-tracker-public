from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi.errors import RateLimitExceeded
from slowapi import _rate_limit_exceeded_handler
from app.settings import settings
from app.limiter import limiter
from app.routers.core import router as core_router
from app.auth.router import router as auth_router

import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Baby Sleep Tracker API",
    version="1.0.0",
    description="API for tracking baby sleep sessions"
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS middleware must be added BEFORE routers
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(core_router)

@app.get("/health")
async def health_check():
    """Health check endpoint for container orchestration"""
    return {"status": "healthy", "environment": settings.environment}

@app.on_event("startup")
async def startup_event():
    logger.info("Baby Sleep Tracker API starting up...")
    logger.info(f"Environment: {settings.environment}")
    logger.info(f"CORS Origins: {settings.cors_origins}")
    logger.info(f"Debug: {settings.debug}")

@app.on_event("shutdown")
async def shutdown_event():
    logger.info("Baby Sleep Tracker API shutting down...")
