# Chess Arena

**Chess Arena** is a lightweight, production-ready, self-hosted online chess platform supporting both **International Chess (Cờ vua)** and **Chinese Chess / Xiangqi (Cờ tướng)**.

Built as a **Full-stack Next.js Modular Monolith** (App Router + Custom Node.js HTTP & Socket.IO Server + TypeScript strict + Tailwind CSS + SVG Chessboards + MySQL/Prisma + Stockfish & Pikafish UCI)—optimized for small self-hosted servers (2–4 vCPU, 2–4 GB RAM), TrueNAS/Portainer, and Nginx/Cloudflare Tunnel deployments.

---

## Key Capabilities

- **Dual Variants**: International Chess (FIDE rules via `chess.js` + extended draw rules) and Chinese Chess / Xiangqi (WXF ruleset on a 9×10 intersection SVG board).
- **Game Modes**:
  - Local Multiplayer (pass-and-play, optional board auto-rotate, undo/redo, clocks).
  - Player vs AI (Stockfish & Pikafish via bounded UCI process pool, levels 1–10).
  - Online Multiplayer (public/private rooms, invite links, guest casual play, ranked matchmaking, spectators, reconnect handling).
- **Analysis & Replay**: Move-by-move replay, PGN/FEN import & export, asynchronous engine evaluation graph.
- **Ranking System**: Per-variant, per-time-control Elo ratings (initial 1200, transactional updates, leaderboards, streaks).
- **Bilingual & Accessible UI**: Light mode default + dark mode toggle, Vietnamese (`vi`) & English (`en`) localization, keyboard & touch friendly.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| Language | TypeScript (strict mode) |
| Full-stack Framework | Next.js 16 (App Router, SSR & Route Handlers) + React 19 |
| Custom Realtime Runtime | Node.js HTTP Server + Socket.IO 4 |
| Styling & Boards | Tailwind CSS 4 + Native Responsive SVG |
| Database & ORM | MySQL 8.4 + Prisma 6 |
| Authentication & Validation | MySQL HTTP-only Cookie Sessions + Argon2id + CSRF + Zod |
| Chess & AI | `chess.js` + Stockfish (UCI), Xiangqi Core + Pikafish (UCI) |
| Testing | Vitest (Unit & Integration) + Playwright (E2E) |
| Packaging & Ops | `pnpm`, Docker Compose, Nginx |

---

## Project Structure

```text
chess-arena/
├── src/
│   ├── app/                # Next.js App Router pages, layouts & /api Route Handlers
│   ├── core/               # Pure game domain: shared interfaces, Chess, Xiangqi, clocks
│   ├── modules/            # Backend modules (auth, users, games, rooms, engines, rankings...)
│   ├── server/             # Unified HTTP + Next.js + Socket.IO bootstrap & WS gateways
│   ├── components/         # UI design system, layout, Chess & Xiangqi SVG boards
│   ├── client/             # Client hooks, i18n dictionaries, Socket.IO client wrapper
│   ├── common/             # Security headers, CSRF, rate-limit, Zod validation, logger
│   ├── config/             # Typed & validated environment configuration
│   └── database/           # Prisma singleton client & DB health checks
├── public/                 # Licensed SVG pieces, sound effects & static assets
├── prisma/                 # schema.prisma, migrations & seed script
├── tests/                  # unit/, integration/ & e2e/ test suites
├── infrastructure/         # Docker & Nginx reverse-proxy configs
├── scripts/                # DB migration, backup, restore & load-test scripts
└── docs/                   # Architecture, rules, security, API, WS & progress docs
```

---

## Quick Start (Local Development)

### Prerequisites

- **Node.js** >= 22.x
- **pnpm** >= 10.x
- **MySQL** 8.4+ (or Docker Compose for database)
- Optional local AI binaries: `stockfish` and `pikafish` on `PATH` (or configured in `.env`)

### Setup

```bash
cp .env.example .env
pnpm install
pnpm prisma generate

# Start MySQL via Docker if it is not already running locally:
docker compose up -d mysql

# Apply database migrations and optional seed:
pnpm db:migrate
pnpm db:seed

# Start unified Next.js + Socket.IO development server:
pnpm dev
```

Open `http://localhost:3000`. To run the Docker app alongside the development server, set `PORT=3001` in `.env` for Docker and configure `ALLOWED_ORIGINS` for that port. To override the development port, set `PORT` in the shell when starting `pnpm dev`.

---

## Verification Commands

```bash
pnpm prisma validate   # Validate Prisma schema
pnpm typecheck         # TypeScript strict check (Next.js app + custom server)
pnpm lint              # ESLint check
pnpm test              # Run Vitest unit & integration tests
pnpm test:e2e          # Run Playwright E2E tests
pnpm build             # Production build (Next.js + server bundle)
```

---

## Docker Compose Deployment

```bash
cp .env.example .env
# Edit .env and set strong SESSION_SECRET, CSRF_SECRET, MYSQL_PASSWORD, and MYSQL_ROOT_PASSWORD
docker compose up -d --build
```

The optional Nginx reverse proxy is managed separately from the app and MySQL containers:

```bash
docker compose -f docker-compose.services.yml up -d
```

Start the main stack first so the shared Docker network and app are available. Set `NGINX_PORT` to change the host port (default `80`).

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for TrueNAS, Portainer, Nginx, and Cloudflare Tunnel (`chess.antv.info`) configuration.

---

## Documentation Index

- [AGENTS.md](AGENTS.md) — Development conventions & constraints
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Modular monolith design & data flow
- [docs/TECH_STACK.md](docs/TECH_STACK.md) — Stack specification & dependency policy
- [docs/DATABASE.md](docs/DATABASE.md) — Prisma schema & concurrency design
- [docs/GAME_RULES.md](docs/GAME_RULES.md) — FIDE Chess & WXF Xiangqi specifications
- [docs/API.md](docs/API.md) — SSR pages & REST Route Handlers
- [docs/WEBSOCKET.md](docs/WEBSOCKET.md) — Socket.IO events & authoritative pipeline
- [docs/AI_ENGINE.md](docs/AI_ENGINE.md) — Stockfish & Pikafish UCI process pool
- [docs/SECURITY.md](docs/SECURITY.md) — Threat model & security controls
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Docker, Nginx, TrueNAS & load testing
- [docs/LICENSES.md](docs/LICENSES.md) — Third-party & engine license compliance
- [docs/TESTING.md](docs/TESTING.md) — Unit, integration & E2E test strategy
- [docs/ROADMAP.md](docs/ROADMAP.md) — 7-phase implementation roadmap
- [docs/PROGRESS.md](docs/PROGRESS.md) — Live phase status & verification log
- [docs/DECISIONS.md](docs/DECISIONS.md) — Architectural Decision Records (ADRs)
