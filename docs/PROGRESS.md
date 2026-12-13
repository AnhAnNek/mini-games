# Implementation Progress — Chess Arena

## Current Phase
**Phase 1 — Foundation** (In Progress)

## Completed Tasks
- [x] Added quiet background music for local and online games, with a separate saved toggle.
- [x] Made the development and Docker host ports independently configurable so both can run alongside each other.
- [x] Added a bilingual check banner above the Xiangqi board for local and online play.
- [x] Added local and private online Xiangqi with a 9×10 intersection board, legal move highlighting, move review, bilingual hints, and shared room clocks, reconnect, and voice controls.
- [x] Added Xiangqi movement and endgame validation for casual games, with coverage for piece blockers, flying generals, repetition, and stalemate as a loss.
- [x] Restored online voice chat when either player reloads and enables their microphone again. The other player keeps their microphone enabled while a fresh WebRTC call is established.
- [x] Made chess move history cells selectable in local and online games, with read-only position review and a return to the live online board.
- [x] Added in-game access to private invite links and restored existing seats when players reopen the link with their original session.
- [x] Added on-demand and optional automatic International Chess hints, with bilingual explanations, for the side to move in local and private unrated games.
- [x] Redesigned the local and online chess screens around a shared responsive board, player rows, move history, controls, and result dialogs. The AI setup page shares the visual system and communicates engine play availability.
- [x] Replaced chess piece glyphs with original Staunton SVGs and added a shared local and online chessboard with pointer drag, keyboard navigation, move animation, and position highlights.
- [x] Fixed clipped focus and selection borders on the online chessboard and oriented the board toward the player's side.
- [x] Fixed production Socket.IO connections for same-origin browser polling without an Origin header.
- [x] Online invite rooms restore the player's seat and game state in the same tab after reload or reconnect using the authenticated guest session.
- [x] Added local two-player International Chess with legal move selection, check/checkmate/draw status, move history, undo, board flip, and new-game controls.
- [x] Added casual online International Chess invite rooms with server-validated/persisted moves, clocks, resignation, and peer-to-peer voice chat signaled through Socket.IO.
- [x] Switched Prisma, the initial migration, Docker Compose, local environment defaults, and database backup/restore scripts from PostgreSQL to MySQL 8.4.
- [x] Inspected target workspace (`/mnt/d/work-spaces`) and host environment (Node v22.22.1, pnpm 10.33.2, Docker 29.1.3, WSL2 `9p` mount awareness).
- [x] Aligned full-stack architecture on **Next.js (App Router) + Custom Node HTTP/Socket.IO Server** Modular Monolith per user request.
- [x] Authored `AGENTS.md`, `README.md`, and complete `docs/*` suite (`ARCHITECTURE.md`, `TECH_STACK.md`, `DATABASE.md`, `GAME_RULES.md`, `API.md`, `WEBSOCKET.md`, `AI_ENGINE.md`, `SECURITY.md`, `DEPLOYMENT.md`, `LICENSES.md`, `TESTING.md`, `ROADMAP.md`, `DECISIONS.md`).

## Current Tasks (Phase 1)
- [ ] Initialize `package.json`, `.npmrc`, TypeScript (`tsconfig.json`, `tsconfig.server.json`), Next.js, Tailwind CSS, and ESLint configs; install pinned dependencies with `pnpm`.
- [ ] Create full Modular Monolith directory skeleton (`src/core`, `src/modules`, `src/server`, `src/components`, `src/client`, `src/common`, `src/config`, `src/database`).
- [ ] Implement complete normalized Prisma MySQL schema (`prisma/schema.prisma`), initial SQL migration, and `prisma/seed.ts`.
- [ ] Build shared design system (light default with dark mode toggle, `vi`/`en` localization, responsive navigation, honest DB-backed Home page, health & readiness endpoints, custom HTTP + Socket.IO server bootstrap).
- [ ] Create `Dockerfile`, `docker-compose.yml`, Nginx reverse proxy config, and backup/restore/migrate scripts.
- [ ] Set up Vitest + Playwright and verify `prisma validate`, `typecheck`, `lint`, `test`, and `build`.

## Pending Phases
- Phase 2 — Core Game (Chess & Xiangqi engines, SVG boards, Local Multiplayer, Clocks)
- Phase 3 — AI Engine Integration (Stockfish & Pikafish UCI process pool, Player vs AI)
- Phase 4 — Online Multiplayer & Auth (Argon2id, sessions, rooms, authoritative Socket.IO gameplay)
- Phase 5 — Ranking & Profiles (Matchmaking, transactional Elo, leaderboards, user stats)
- Phase 6 — Advanced Features (Spectators, replay, async analysis, i18n/a11y polish, admin)
- Phase 7 — Production Hardening (Security review, full E2E, load testing, Docker/Nginx verification)

## Known Issues & Environment Notes
- `stockfish` and `pikafish` binaries are not pre-installed globally on the WSL2 host; `Dockerfile` and local engine configuration support configurable binary paths (`STOCKFISH_PATH`, `PIKAFISH_PATH`) with graceful health reporting when absent locally.
- MySQL local connection defaults to `localhost:3306` (can be started anytime via `docker compose up -d mysql`); Home page SSR degrades gracefully with an honest status notice if MySQL is offline during local UI preview.
