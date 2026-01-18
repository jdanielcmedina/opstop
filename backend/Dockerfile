# Multi-stage build: Frontend + Backend with PM2
# Build context is project root

# Stage 1: Build Frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /frontend

# Copy frontend package files
COPY frontend/package*.json ./
RUN npm ci

# Copy frontend source
COPY frontend/ ./

# Build frontend
RUN npm run build

# Stage 2: Backend with Frontend and PM2
FROM node:20-alpine

WORKDIR /app

# Install PM2 globally for process management
RUN npm install -g pm2

# Copy backend package files
COPY backend/package*.json ./

# Install backend dependencies (including PM2 as dependency)
RUN npm install --omit=dev && npm install pm2 --save

# Copy backend application files
COPY backend/ ./

# Copy built frontend from stage 1
COPY --from=frontend-builder /frontend/dist ./public

# Copy PM2 ecosystem config
COPY backend/ecosystem.config.cjs ./

# Create uploads directory and logs directory
RUN mkdir -p storage/uploads logs

# Expose port
EXPOSE 3001

# Start application with PM2 (ensures it never goes down)
CMD ["pm2-runtime", "start", "ecosystem.config.cjs"]
