# syntax=docker/dockerfile:1.7

# -----------------------------------------------------------------------------
# Stage 1: Install dependencies with pinned pnpm lockfile
# -----------------------------------------------------------------------------
FROM node:22-bookworm-slim AS deps

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.33.2 --activate

COPY package.json pnpm-lock.yaml .npmrc ./
COPY prisma ./prisma

RUN pnpm install --frozen-lockfile

# -----------------------------------------------------------------------------
# Stage 2: Generate Prisma Client & Build Next.js + Custom Socket.IO Server
# -----------------------------------------------------------------------------
FROM node:22-bookworm-slim AS builder

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.33.2 --activate
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

RUN pnpm db:generate && pnpm build && pnpm prune --prod

# -----------------------------------------------------------------------------
# Stage 3: Minimal Non-Root Production Runtime
# -----------------------------------------------------------------------------
FROM node:22-bookworm-slim AS runner

WORKDIR /app

# Install runtime dependencies: OpenSSL (Prisma), curl/wget-free healthcheck via node,
# and Stockfish UCI engine (GPLv3 — see docs/LICENSES.md).
# Pikafish binary + pikafish.nnue can be mounted into /usr/local/bin/pikafish
# or baked in via a build-time engine image override.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl stockfish \
  && rm -rf /var/lib/apt/lists/* \
  && ln -sf /usr/games/stockfish /usr/local/bin/stockfish

# Create dedicated non-root user
RUN groupadd --gid 10001 chessarena \
  && useradd --uid 10001 --gid chessarena --shell /usr/sbin/nologin --create-home chessarena

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOST=0.0.0.0
ENV PORT=3000
ENV STOCKFISH_PATH=/usr/local/bin/stockfish
ENV PIKAFISH_PATH=/usr/local/bin/pikafish

COPY --from=builder --chown=chessarena:chessarena /app/package.json ./package.json
COPY --from=builder --chown=chessarena:chessarena /app/next.config.ts ./next.config.ts
COPY --from=builder --chown=chessarena:chessarena /app/node_modules ./node_modules
COPY --from=builder --chown=chessarena:chessarena /app/.next ./.next
COPY --from=builder --chown=chessarena:chessarena /app/dist ./dist
COPY --from=builder --chown=chessarena:chessarena /app/public ./public
COPY --from=builder --chown=chessarena:chessarena /app/prisma ./prisma
COPY --from=builder --chown=chessarena:chessarena /app/docs/LICENSES.md ./docs/LICENSES.md

USER chessarena

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/server/main.js"]
