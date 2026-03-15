# Multi-stage build for FastAPI backend with Poetry
FROM python:3.11-slim AS builder

# Install poetry
RUN pip install poetry==1.7.1

# Set working directory
WORKDIR /app

# Copy poetry files
COPY pyproject.toml poetry.lock poetry.toml ./

# Configure poetry to not create virtual env (we're in a container)
ENV POETRY_VIRTUALENVS_CREATE=false

# Install dependencies (--no-dev is deprecated, use --only main)
RUN poetry install --only main --no-interaction --no-ansi

# Final stage
FROM python:3.11-slim

# Set working directory
WORKDIR /app

# Copy installed packages from builder
COPY --from=builder /usr/local/lib/python3.11/site-packages /usr/local/lib/python3.11/site-packages
COPY --from=builder /usr/local/bin /usr/local/bin

# Copy application code
COPY . .

# Create non-root user for security
RUN useradd -m -u 1000 appuser && chown -R appuser:appuser /app
USER appuser

# CHANGED: expose 8080 (Cloud Run default; not strictly required but nice for humans)
EXPOSE 8080

# REMOVED: Docker HEALTHCHECK (Cloud Run ignores it and it pulls in requests just for health)
# If you want health probes, implement a /health or /healthz endpoint in FastAPI instead
# and let Cloud Run / Load Balancer hit that.

# CHANGED: respect Cloud Run's PORT env var, default to 8080 locally
ENV PORT=8080

# CHANGED: use $PORT instead of hard-coding 8000
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
