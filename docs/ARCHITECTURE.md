# Software Architecture — Chess Arena

## 1. Architectural Style: Next.js Full-stack Modular Monolith

Chess Arena runs as a single **Next.js + Custom Node.js HTTP & Socket.IO** Modular Monolith optimized for predictable latency, unified TypeScript domain sharing, and low resource footprint (2–4 vCPU, 2–4 GB RAM).

```mermaid
flowchart TD
    Browser["Browser (Next.js SSR/RSC + React Client + SVG Board + Socket.IO Client)"]
    Nginx["Nginx / Cloudflare Tunnel"]
    Server["Unified Node HTTP Server (Next.js App Router + Socket.IO Gateway)"]
    Modules["Domain Modules (Auth, Games, Rooms, Matchmaking, Rankings, Analysis)"]
    Core["Pure Game Domain Core (IGameEngine: Chess FIDE & Xiangqi WXF)"]
    Pool["Bounded UCI Engine Pool (Child Processes)"]
    SF["Stockfish Process"]
    PF["Pikafish Process"]
    PG[("MySQL 8.4 (Prisma ORM)")]

    Browser <-->|"HTTPS / WSS"| Nginx
    Nginx <-->|"HTTP / WebSocket Upgrade"| Server
    Server --> Modules
    Modules --> Core
    Modules <--> PG
    Modules --> Pool
    Pool --> SF
    Pool --> PF
```

## 2. Layer Boundaries

1. **Presentation & Transport Layer (`src/app/`, `src/components/`, `src/server/ws/`)**
   - Server-Side Renders pages with **Next.js App Router** Server Components for instant page loads and real database-backed views (no fake stats).
   - Exposes REST JSON endpoints via Next.js Route Handlers (`src/app/api/...`).
   - Attaches **Socket.IO** to the same Node HTTP server (`src/server/main.ts`) for authoritative real-time gameplay, clocks, matchmaking, and spectators.
2. **Application Module Layer (`src/modules/*`)**
   - Encapsulates business orchestration cleanly separated from React components and HTTP/WS handlers: authentication, room lifecycle, matchmaking queues, move persistence, authoritative clock calculation, Elo transactions, and background analysis scheduling.
   - Enforces authorization, idempotency (`requestId`), and optimistic concurrency (`expectedVersion`).
3. **Domain Core Layer (`src/core/*`)**
   - Pure TypeScript with zero framework, React, or database dependencies (reusable on server for authoritative validation and on client for responsive local multiplayer / legal-move previews).
   - Defines a unified `IGameEngine` contract implemented independently by `ChessEngine` (International Chess) and `XiangqiEngine` (Chinese Chess).
4. **Infrastructure Layer (`src/database/`, `src/config/`, `src/common/`, UCI Adapters)**
   - `prisma` singleton manages pooled MySQL connections and graceful shutdown hooks.
   - UCI process manager wraps `child_process.spawn` (`shell: false`) with bounded concurrency, priority queuing, health probes, and automatic crash recovery.

## 3. Module Catalogue

| Module | Responsibility |
| :--- | :--- |
| `auth` | Guest & registered sessions, Argon2id hashing, cookie rotation, CSRF tokens, login rate limiting |
| `users` | Profiles, avatars, preferences (theme, language, board/piece theme), account deletion |
| `games` | Game lifecycle, authoritative clock calculation, move validation & persistence |
| `rooms` | Public/private lobbies, room codes, invitation URLs, rematch orchestration |
| `matchmaking` | In-memory rating-window queue per variant & time-control category |
| `engines` | Shared UCI protocol adapter, process pool, Stockfish & Pikafish providers |
| `rankings` | Transactional Elo calculation, K-factor rules, leaderboards, rating history |
| `history` | Personal & public completed game archives, FEN/PGN export & share links |
| `analysis` | Low-priority asynchronous engine evaluation jobs & candidate move lines |
| `spectators` | Read-only live game subscriptions with move/clock broadcasts |
| `notifications` | In-app toast/realtime notifications (draw offers, rematch invites, match found) |
| `settings` | Platform configuration & runtime feature flags (e.g., AI binary availability) |
| `admin` | User moderation, engine pool diagnostics, audit log inspection |
| `health` | Liveness (`/api/health`) and readiness (`/api/health/ready` checking DB & engine pool) |

## 4. Shared Game Engine Interface

Both variants implement a strict polymorphic contract in `src/core/game/`:

- `variant`: `'CHESS' | 'XIANGQI'`
- `loadPosition(fen?: string): void`
- `exportFen(): string`
- `getTurn(): PlayerSide`
- `getLegalMoves(from?: string): MoveDescriptor[]`
- `validateAndApplyMove(move: MoveInput): MoveOutcome`
- `isInCheck(side?: PlayerSide): boolean`
- `getGameTermination(): TerminationState`

## 5. Graceful Shutdown

On `SIGTERM` / `SIGINT` in `src/server/main.ts`:
1. Close Socket.IO server and stop accepting new HTTP connections.
2. Send `quit` to active Stockfish/Pikafish child processes (with `SIGKILL` timeout fallback).
3. Disconnect Prisma MySQL pool cleanly and exit.
