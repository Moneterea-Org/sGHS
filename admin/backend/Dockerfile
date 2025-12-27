# Multi-stage Dockerfile for Admin Backend (NestJS)
# Build context: . (repository root)
# This Dockerfile is located at: admin/backend/Dockerfile.dokploy
# 
# This Dockerfile uses a multi-stage build to:
# 1. Generate Prisma client from shared-database
# 2. Build the NestJS application
# 3. Create a minimal production image

# ============================================================================
# Stage 1: Shared Database Dependencies & Prisma Client Generation
# ============================================================================
FROM node:20-alpine AS shared-db

WORKDIR /shared-db

# Copy shared-database files needed for Prisma generation
COPY shared-database/package*.json ./
COPY shared-database/prisma ./prisma

# Install shared-database dependencies (includes Prisma CLI)
# npm ci installs all dependencies including dev by default
RUN npm ci

# Generate Prisma client
# This creates prisma/generated/client/ with all the TypeScript types and runtime
RUN npm run prisma:generate

# ============================================================================
# Stage 2: Backend Dependencies & Build
# ============================================================================
FROM node:20-alpine AS build

WORKDIR /app

# Set up directory structure that matches the link script's expectations
# The script expects: backend/ with shared-database at ../../shared-database
# So we'll create: /app/admin/backend/ and /app/shared-database/
RUN mkdir -p admin/backend

# Copy package files for backend
COPY admin/backend/package*.json ./admin/backend/

# Copy scripts needed for linking (before npm ci, since postinstall hook needs them)
COPY admin/backend/scripts ./admin/backend/scripts

# Install all dependencies (including dev dependencies for build)
# Skip scripts during install since shared-database isn't available yet
WORKDIR /app/admin/backend
RUN npm ci --ignore-scripts

# Copy shared-database with generated Prisma client from previous stage
# Place it at /app/shared-database (two levels up from admin/backend)
WORKDIR /app
COPY --from=shared-db /shared-db ./shared-database

# Replace installed @prisma/client with generated client
# Generated client includes everything: types, models, runtime, and package.json with #main-entry-point
WORKDIR /app/admin/backend
RUN rm -rf node_modules/@prisma/client && \
    cp -r ../../shared-database/prisma/generated/client node_modules/@prisma/client

# Copy source code and configuration files
COPY admin/backend/src ./src
COPY admin/backend/tsconfig*.json ./
COPY admin/backend/nest-cli.json ./
COPY admin/backend/eslint.config.mjs ./

# Build the NestJS application
# This compiles TypeScript to JavaScript in the dist/ directory
RUN npm run build

# ============================================================================
# Stage 3: Production Runtime
# ============================================================================
FROM node:20-alpine AS production

WORKDIR /app

# Set production environment
ENV NODE_ENV=production

# Set up directory structure matching build stage
RUN mkdir -p admin/backend

# Install production dependencies only
COPY admin/backend/package*.json ./admin/backend/
WORKDIR /app/admin/backend
RUN npm ci --only=production --ignore-scripts && \
    npm cache clean --force

# Copy shared-database with generated Prisma client
# Place it at /app/shared-database (two levels up from admin/backend)
WORKDIR /app
COPY --from=shared-db /shared-db ./shared-database

# Replace installed @prisma/client with generated client
# Generated client includes everything: types, models, runtime, and package.json with #main-entry-point
WORKDIR /app/admin/backend
RUN rm -rf node_modules/@prisma/client && \
    cp -r ../../shared-database/prisma/generated/client node_modules/@prisma/client

# Copy built application from build stage
COPY --from=build /app/admin/backend/dist ./dist

# Ensure Prisma client package.json is readable before switching users
RUN chmod -R u+r node_modules/@prisma/client && \
    chmod 644 node_modules/@prisma/client/package.json

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001

# Change ownership of app directory
RUN chown -R nestjs:nodejs /app

# Switch to non-root user
USER nestjs

# Set working directory to backend for runtime
WORKDIR /app/admin/backend

# Expose port (Dokploy will handle port mapping)

EXPOSE 3000

# Health check endpoint - use /api (root endpoint with global prefix)
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})" || exit 1

# Start the NestJS production server
CMD ["npm", "run", "start:prod"]
