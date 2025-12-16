FROM node:20-alpine AS base

# ------------------------
# Dependencies
# ------------------------
FROM base AS deps
RUN apk add --no-cache libc6-compat python3 make g++
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

# ------------------------
# Builder
# ------------------------
FROM base AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Prisma precisa de DATABASE_URL no build (fake, não conecta)
ENV DATABASE_URL="postgresql://user:pass@localhost:5432/dummy"

# Ensure Prisma uses schema.prisma (Prisma v6) and does not try to load prisma.config.ts
RUN rm -f prisma.config.ts

# Generate Prisma client
RUN npx prisma generate

# Build Next.js
RUN npm run build

# ------------------------
# Runner (production)
# ------------------------
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

# Create non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy built app
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# Copy Prisma artifacts
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
