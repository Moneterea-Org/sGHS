# Multi-stage Dockerfile for Admin Backend (NestJS)
# Build context: admin/backend

# ============================================================================
# Stage 1: Build
# ============================================================================
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies (skip postinstall since scripts aren't copied yet)
COPY package.json package-lock.json* ./
# Copy shared-database (synced copy) for Prisma client generation
COPY shared-database ./shared-database/
RUN npm install --ignore-scripts

# Generate shared Prisma client
RUN cd shared-database && npm install && npm run prisma:generate

# Copy source and build
COPY . .
# Link Prisma client manually (script expects different path structure)
RUN rm -rf node_modules/@prisma/client && \
    mkdir -p node_modules/@prisma && \
    ln -sf ../../shared-database/prisma/generated/client node_modules/@prisma/client
RUN npm run build

# ============================================================================
# Stage 2: Production
# ============================================================================
FROM node:20-alpine

# Install OpenSSL for Prisma (required for query engine)
# Modern Prisma (4.0.0+) supports OpenSSL 3.x which is included in Alpine 3.17+
RUN apk add --no-cache openssl

WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs && adduser -S nestjs -u 1001

# Install production dependencies (skip postinstall since we copy generated client)
COPY package.json ./
RUN npm install --prod --no-frozen-lockfile --ignore-scripts

# Copy built application and shared-database
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/shared-database ./shared-database

# Create symlink for @prisma/client to resolve at runtime
# This allows Node.js to find the Prisma client when importing @prisma/client
# Link to the shared-database generated client
RUN rm -rf node_modules/@prisma/client && \
    mkdir -p node_modules/@prisma && \
    ln -sf ../../shared-database/prisma/generated/client node_modules/@prisma/client

# Change ownership
RUN chown -R nestjs:nodejs /app

USER nestjs

EXPOSE 40003

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:40003/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application (NestJS outputs to dist/main.js)
CMD ["node", "dist/main.js"]