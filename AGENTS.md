# AGENTS.md — Persistent Development Conventions for Chess Arena

## 1. Project Identity

- **Name**: Chess Arena
- **Goal**: Production-ready, self-hosted online chess platform supporting **International Chess (Cờ vua)** and **Chinese Chess / Xiangqi (Cờ tướng)** across Local Multiplayer, Player vs AI, Online Multiplayer, Game Replay/Analysis, and Ranked Elo Leaderboards.
- **Architecture**: Full-stack **Modular Monolith** built with **Next.js (App Router + React + TypeScript strict)** hosted on a custom Node.js HTTP + **Socket.IO** server (`src/server/main.ts`) so SSR, REST API Route Handlers, real-time WebSockets, and bounded UCI engine pools run cohesively in a single self-hosted service.

## 2. Technology Stack Constraints

- **Core Stack**: TypeScript (`strict: true`), Next.js (App Router), React, Tailwind CSS, SVG chessboards, Socket.IO (`socket.io` + `socket.io-client`), MySQL 8.4, Prisma ORM, Zod (DTO/input validation), `chess.js`, dedicated TypeScript Xiangqi WXF core, Stockfish (UCI), Pikafish (UCI), Argon2id (`argon2`), Vitest, Playwright, `pnpm`, Docker Compose, Nginx.
- **No Unnecessary Infrastructure**: Do **NOT** introduce Kubernetes, Microservices, Redis, RabbitMQ, or Kafka unless a concrete bottleneck is measured and documented in `docs/DECISIONS.md`.
- **Dependency Hygiene**:
  - Pin exact package versions (`save-exact=true` in `.npmrc`) and always commit `pnpm-lock.yaml`.
  - Host caution: `/mnt/d/work-spaces/` contains a stray parent `node_modules/` folder. Every required runtime and dev package MUST be explicitly listed in `/mnt/d/work-spaces/chess-arena/package.json` so Node never resolves packages from parent directories.

## 3. Architectural & Code Rules

1. **Separation of Concerns**:
   - `src/core/` holds pure, framework-agnostic game domain logic (`game/` shared interfaces & clock math, `chess/` FIDE adapter, `xiangqi/` WXF engine). `src/core/` MUST NOT import React, Next.js `next/*`, Socket.IO, or Prisma.
   - `src/modules/` holds domain/application services (`auth`, `users`, `games`, `rooms`, `matchmaking`, `engines`, `rankings`, `history`, `analysis`, `spectators`, `notifications`, `settings`, `admin`, `health`). Business logic lives here—never inside React UI components or thin Route Handlers.
   - `src/app/` holds Next.js App Router pages, layouts, and thin `/api/*` Route Handlers.
   - `src/server/` holds the unified Node HTTP + Next.js + Socket.IO bootstrap (`main.ts`), WebSocket gateways, and graceful shutdown orchestration.
   - `src/components/` and `src/client/` hold reusable UI components, SVG chessboards, theme/language providers, and typed client hooks.
2. **Server Authority**:
   - Never trust client-submitted board FEN, move legality, remaining clock time, game result, or Elo delta.
   - Every online move mutation must authenticate the session, verify room/game permissions, check `status` and `currentTurn`, check `expectedVersion` (optimistic concurrency), validate via `src/core/`, compute elapsed server clock time, persist transactionally, and broadcast authoritative state.
3. **AI Engine Safety**:
   - Spawn Stockfish and Pikafish via `child_process.spawn` with explicit argument arrays (`shell: false`). Never execute engine commands via a shell.
   - Enforce bounded process pools, request queues, timeouts (`ENGINE_MOVE_TIMEOUT_MS`), and validate every engine move against `src/core/` rules before applying.
   - Never allow hints, undo, or live engine assistance in active **ranked** games.
4. **UI/UX & Honesty**:
   - Light mode by default with optional dark mode (`class` strategy).
   - Bilingual localization in **Vietnamese (`vi`)** and **English (`en`)**.
   - **No fake statistics**: display real database/live metrics or an honest empty/unavailable state.
   - International Chess renders pieces **inside 8×8 squares**; Xiangqi renders pieces **on 9×10 grid intersections**.

## 4. Security Baseline

- Passwords hashed exclusively with **Argon2id**.
- Sessions stored in MySQL with secure HTTP-only cookies (`HttpOnly`, `SameSite=Lax`, `Secure` in production) and rotated upon authentication.
- CSRF protection enforced on all state-changing HTTP requests (`POST`, `PUT`, `PATCH`, `DELETE`).
- Strict schema validation (Zod DTOs) on all HTTP Route Handlers and Socket.IO payloads.
- Content Security Policy (CSP) and security headers configured on HTTP responses.
- Never hardcode secrets or commit `.env`. Keep `.env.example` synchronized.

## 5. Verification & Definition of Done

Before completing any phase:

1. `pnpm prisma validate` and `pnpm prisma generate` succeed.
2. `pnpm typecheck` passes with zero TypeScript errors.
3. `pnpm lint` passes with zero errors.
4. `pnpm test` (Vitest unit & integration suites) passes.
5. `pnpm build` (Next.js production build + custom server compile) succeeds.
6. Update `docs/PROGRESS.md` and relevant files in `docs/`.
