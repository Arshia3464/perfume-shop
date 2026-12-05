# syntax=docker/dockerfile:1
# Mirrors .github/workflows/ci.yml: Node 22 + pnpm 9, frozen lockfile, NODE_ENV=production build.

FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat \
 && npm install -g pnpm@9
ENV NEXT_TELEMETRY_DISABLED=1

# ---------- 1. Install dependencies (incl. devDependencies, like CI) ----------
FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod=false

# ---------- 2. Migrator & Seeder: runs migrations and optional seed ----------
FROM deps AS migrator
WORKDIR /app
COPY drizzle.config.ts tsconfig.json ./
COPY drizzle ./drizzle
COPY src/db ./src/db
COPY public/seed ./public/seed
CMD ["pnpm", "run", "db:migrate"]

# ---------- 3. Build the Next.js app ----------
FROM deps AS builder
WORKDIR /app
COPY . .
# src/env.ts validates these at import time, so the build needs *some* value.
# These are build-only placeholders (same idea as CI); real values are injected
# at runtime by docker-compose. All pages are dynamic, so nothing is baked in.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build" \
    BETTER_AUTH_SECRET="build-time-placeholder-secret-32-characters" \
    BETTER_AUTH_URL="http://localhost:3000" \
    S3_ENDPOINT="http://localhost:9000" \
    S3_ACCESS_KEY="build" \
    S3_SECRET_KEY="build" \
    S3_BUCKET_NAME="build"
RUN NODE_ENV=production pnpm run build

# ---------- 4. Minimal runtime image ----------
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
