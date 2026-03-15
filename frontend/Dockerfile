# Multi-stage build for React frontend with Nginx

# Stage 1: Build the React app
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# CHANGED: install ALL deps for build (devDependencies included)
# 'npm ci --only=production' will often break builds because build tools are dev deps
RUN npm ci

# Copy source code (includes .env.production)
COPY . .

# Build the app
# Vite automatically uses .env.production in production mode
RUN npm run build

# Stage 2: Serve with Nginx
# (you can bump this to 1.27-alpine if you like, just keep consistency with nginx.conf)
FROM nginx:1.25-alpine

WORKDIR /usr/share/nginx/html

# Copy custom nginx config
# CHANGED: make sure your nginx.conf listens on 8080 (see note below)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy built assets from builder stage
# CHANGED (optional): ensure this path matches your tool:
# - Vite: dist
# - CRA: build
COPY --from=builder /app/dist ./

# REMOVED: Docker HEALTHCHECK (Cloud Run won't use it and alpine image may not have wget)
# HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
#   CMD wget --no-verbose --tries=1 --spider http://localhost:80/ || exit 1

# Cloud Run requires port 8080
EXPOSE 8080

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
