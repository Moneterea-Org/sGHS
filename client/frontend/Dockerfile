# Use Bun's official image
FROM oven/bun:1 AS base
WORKDIR /app

########################################
# Dependencies stage
########################################
FROM base AS deps

# Copy only package files from *frontend* folder (this is the context root)
COPY package.json bun.lock* ./

RUN bun install --no-save --frozen-lockfile

########################################
# Build stage
########################################
FROM base AS builder
WORKDIR /app

# Accept build arguments for environment variables
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME

# Set NODE_ENV to production for build
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Set build-time environment variables (these get embedded in the Next.js build)
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=${NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}

# Copy installed node_modules from deps
COPY --from=deps /app/node_modules ./node_modules

# Copy the rest of the frontend code
COPY . .

# Build Next.js app with NODE_ENV=production
# Skip prebuild script (sync:content) as it requires files outside Docker context
# Content should already be synced in the source code
RUN NODE_ENV=production bun run next build

########################################
# Runtime stage
########################################
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=40004
ENV HOSTNAME=0.0.0.0

# Create a non-root user
RUN groupadd --system --gid 1001 nodejs \
    && useradd --system --uid 1001 --gid nodejs --shell /bin/bash nextjs

# Copy standalone Next.js output
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 40004

CMD ["bun", "./server.js"]