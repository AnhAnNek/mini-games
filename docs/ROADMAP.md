# Implementation Roadmap — Chess Arena

## Phase 1 — Foundation (Current)
- Inspect environment and establish Next.js Full-stack Modular Monolith architecture.
- Initialize Next.js 15 (App Router) + Custom Node HTTP/Socket.IO server (`src/server/main.ts`) + TypeScript strict + Tailwind CSS + `pnpm` pinned dependencies.
- Create complete modular directory structure (`src/core`, `src/modules`, `src/server`, `src/components`, `src/client`, `src/common`, `src/config`, `src/database`).
- Implement normalized MySQL Prisma schema (all 13 domain entities), initial SQL migration, and seed script.
- Implement shared layout, dark/light theme, Vietnamese & English (`vi`/`en`) localization, honest database-backed Home page, and `/api/health` + `/api/health/ready` probes.
- Create multi-stage `Dockerfile`, `docker-compose.yml`, Nginx reverse-proxy config, and DB operational scripts.
- Configure Vitest + Playwright testing infrastructure with passing Phase 1 unit tests and full production build verification.

## Phase 2 — Core Game
- Implement `ChessEngine` (`chess.js` + FIDE 3/5-fold & 50/75-move draw distinction).
- Implement `XiangqiEngine` (9×10 WXF ruleset, blockers, flying general, cannon screen, stalemate-as-loss, perpetual check/chase).
- Build interactive SVG Chessboard (8×8 squares) and SVG Xiangqi Board (9×10 intersections) with click-to-move, drag-and-drop, touch, highlights, rotation, sound, and themes.
- Build Local Multiplayer mode with configurable timers, undo/redo, captured pieces, and move history.
- Add comprehensive unit tests for both variants and clocks.

## Phase 3 — AI Engine Integration
- Build generic non-blocking UCI child-process adapter and bounded priority process pool.
- Integrate Stockfish (Chess) and Pikafish (Xiangqi) with variant-aware difficulty levels 1–10.
- Build Player vs AI page and REST/WS flows, hints (permitted modes only), and authenticated history saving.

## Phase 4 — Online Multiplayer & Authentication
- Implement Argon2id registration/login, guest sessions, HTTP-only cookie rotation, CSRF protection, and login rate limiting.
- Implement public/private rooms, invite links, Socket.IO authoritative 9-step move pipeline, server clocks, resign/draw/rematch, and reconnect handling.

## Phase 5 — Ranking & Profiles
- Implement matchmaking queues (casual & ranked), transactional Elo ratings per variant & time-control category, leaderboards, and player profile statistics/streaks.

## Phase 6 — Advanced Features
- Implement live spectators, interactive game replay, FEN/PGN import/export, asynchronous post-game engine analysis with evaluation graph, admin dashboard, and a11y polish.

## Phase 7 — Production Hardening
- Full security audit, Vitest + Playwright E2E suite execution, reproducible load test benchmark on 2–4 vCPU / 2–4 GB RAM budget, Docker Compose + Nginx + WebSocket verification.
