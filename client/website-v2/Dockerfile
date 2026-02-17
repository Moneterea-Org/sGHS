# Build context: apps/website/main (Coolify uses Dockerfile directory as context).
# Uses Bun for install and build.
#
FROM oven/bun:1-alpine AS base
WORKDIR /app

########################################
# Dependencies
########################################
FROM base AS deps
COPY package.json ./
COPY source.config.ts ./
COPY content ./content
RUN bun install --frozen-lockfile || bun install

########################################
# Build
########################################
FROM base AS builder
WORKDIR /app

RUN apk add --no-cache git

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV SKIP_ENV_VALIDATION=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN bun run build

########################################
# Runtime (Next.js standalone)
########################################
FROM base AS runner
WORKDIR /app

RUN apk add --no-cache nodejs

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup -g 1001 nodejs \
    && adduser -D -S -u 1001 -G nodejs nextjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
