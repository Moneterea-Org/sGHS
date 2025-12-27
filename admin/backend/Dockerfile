# Multi-stage Dockerfile for Admin Backend (NestJS)
# Build context: admin/backend (service directory)
# This Dockerfile is located at: admin/backend/Dockerfile
# 
# This Dockerfile uses a multi-stage build to:
# 1. Generate Prisma client from local shared-database copy
# 2. Build the NestJS application
# 3. Create a minimal production image

# ============================================================================
# Stage 1: Backend Dependencies & Build
# ============================================================================
FROM node:20-alpine AS build

WORKDIR /app

# Copy package files for backend
COPY package*.json ./

# Copy shared-database (schema and migrations) - synced locally
COPY shared-database ./shared-database

# Install all dependencies (including dev dependencies for build)
# Prisma is in devDependencies, so it will be installed
RUN npm ci

# Generate Prisma client from local schema (to custom output location)
RUN npx prisma generate --schema=./shared-database/prisma/schema.prisma

# Copy generated client to node_modules/@prisma/client for proper TypeScript resolution
# Remove any existing @prisma/client first
RUN rm -rf node_modules/@prisma/client && \
    cp -r ./shared-database/prisma/generated/client node_modules/@prisma/client && \
    chmod -R u+r node_modules/@prisma/client

# Verify Prisma client was generated correctly with all types and exports
RUN test -f node_modules/@prisma/client/index.d.ts && \
    test -f node_modules/@prisma/client/index.js && \
    test -f node_modules/@prisma/client/package.json && \
    grep -q '"types"' node_modules/@prisma/client/package.json && \
    grep -q "Staff" node_modules/@prisma/client/index.d.ts && \
    grep -q "User" node_modules/@prisma/client/index.d.ts && \
    echo "✅ Prisma client generated successfully with all types"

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
# Stage 2: Production Runtime
# ============================================================================
FROM node:20-alpine AS production

WORKDIR /app

# Set production environment
ENV NODE_ENV=production

# Install production dependencies only
COPY package*.json ./
RUN npm ci --only=production --ignore-scripts && \
    npm cache clean --force

# Copy Prisma client from build stage (already generated with all types)
# The Prisma client was generated in the build stage and includes all necessary files
COPY --from=build /app/node_modules/@prisma/client ./node_modules/@prisma/client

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

# Health check endpoint - use /api/health (dedicated health check endpoint)
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})" || exit 1

# Start the NestJS production server
CMD ["npm", "run", "start:prod"]
