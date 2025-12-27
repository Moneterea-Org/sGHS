# Multi-stage Dockerfile for Admin Backend (NestJS)
# Build context: admin/backend (service directory)
# This Dockerfile is located at: admin/backend/Dockerfile
# 
# This Dockerfile uses a multi-stage build to:
# 1. Generate Prisma client from shared-database (local copy)
# 2. Build the NestJS application
# 3. Create a minimal production image

# ============================================================================
# Stage 1: Shared Database Dependencies & Prisma Client Generation
# ============================================================================
FROM node:20-alpine AS shared-db

WORKDIR /shared-db

# Copy shared-database files needed for Prisma generation
# shared-database is synced locally in admin/backend/shared-database/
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

# Copy package files for backend
COPY package*.json ./

# Copy scripts needed for linking (before npm ci, since postinstall hook needs them)
COPY scripts ./scripts

# Install all dependencies (including dev dependencies for build)
# Skip scripts during install since shared-database isn't available yet
RUN npm ci --ignore-scripts

# Copy shared-database (schema and migrations, but we'll regenerate client)
COPY --from=shared-db /shared-db ./shared-database

# Install Prisma CLI locally for regeneration
RUN npm install prisma@^6.19.0 --save-dev

# Regenerate Prisma client in build stage to ensure types are available for TypeScript
# This ensures the client is generated with the correct paths and TypeScript can resolve it
WORKDIR /app/shared-database
RUN npx prisma generate

# Return to app directory and replace installed @prisma/client with freshly generated client
WORKDIR /app
RUN rm -rf node_modules/@prisma/client && \
    cp -r ./shared-database/prisma/generated/client node_modules/@prisma/client && \
    chmod -R u+r node_modules/@prisma/client

# Verify Prisma client is properly set up (check for key files and recentActivity model)
RUN test -f node_modules/@prisma/client/package.json && \
    test -f node_modules/@prisma/client/index.d.ts && \
    test -f node_modules/@prisma/client/index.js && \
    (grep -q "recentActivity" node_modules/@prisma/client/index.d.ts || echo "⚠️  recentActivity not found in types") && \
    echo "✅ Prisma client files verified"

# Copy source code and configuration files
COPY src ./src
COPY tsconfig*.json ./
COPY nest-cli.json ./

# Clear any TypeScript build cache to ensure fresh compilation
RUN rm -rf dist tsconfig.build.tsbuildinfo 2>/dev/null || true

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

# Install production dependencies only
COPY package*.json ./
RUN npm ci --only=production --ignore-scripts && \
    npm cache clean --force

# Copy shared-database with generated Prisma client
COPY --from=shared-db /shared-db ./shared-database

# Replace installed @prisma/client with generated client
# Generated client includes everything: types, models, runtime, and package.json with #main-entry-point
RUN rm -rf node_modules/@prisma/client && \
    cp -r ./shared-database/prisma/generated/client node_modules/@prisma/client

# Copy built application from build stage
COPY --from=build /app/dist ./dist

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

# Expose port (Dokploy will handle port mapping)
EXPOSE 3000

# Health check endpoint - use /api (root endpoint with global prefix)
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000/api', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})" || exit 1

# Start the NestJS production server
CMD ["npm", "run", "start:prod"]
