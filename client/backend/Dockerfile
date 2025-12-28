# Multi-stage Dockerfile for Client Backend (NestJS)
# Build context: client/backend

# ============================================================================
# Stage 1: Build
# ============================================================================
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package.json ./
COPY prisma ./prisma/
RUN npm install --frozen-lockfile || npm install

# Copy source and build
COPY . .
RUN npm run prisma:generate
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

# Copy built application and Prisma files
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma

# Change ownership
RUN chown -R nestjs:nodejs /app

USER nestjs

EXPOSE 40003

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:40003/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application (NestJS outputs to dist/main.js)
CMD ["node", "dist/main.js"]

