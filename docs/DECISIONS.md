# Architectural Decisions Log (ADR) — Chess Arena

## ADR-001: Next.js Full-stack Modular Monolith with Custom HTTP + Socket.IO Server
- **Context**: The user explicitly chose Next.js for full-stack productivity while requiring authoritative Socket.IO real-time gameplay, server-managed game clocks, and a persistent Stockfish/Pikafish UCI process pool within a lightweight self-hosted deployment.
- **Decision**: Use Next.js (App Router, SSR Server Components, Route Handlers) hosted inside a unified Node.js `http.Server` (`src/server/main.ts`) that attaches Socket.IO and shares the in-process `src/modules/*` and `src/core/*` layers.
- **Consequences**: Single container (`app`) + `mysql`, zero CORS headaches between frontend and backend, shared TypeScript strict types end-to-end, persistent WebSocket connections and bounded UCI child processes, clean `SIGTERM` graceful shutdown.

## ADR-002: Strict Separation of Pure Domain Core (`src/core`) from Next.js
- **Context**: Mixing game rule validation or database queries directly into React components or Route Handlers makes testing brittle and risks client/server state divergence.
- **Decision**: Keep `src/core/{game,chess,xiangqi}` 100% framework-free TypeScript implementing `IGameEngine`, and place business orchestration in `src/modules/*`.
- **Consequences**: The exact same verified `ChessEngine` and `XiangqiEngine` execute fast unit tests in Vitest, validate authoritative online moves on the server, and power zero-latency local multiplayer in the browser.

## ADR-003: MySQL Sessions & No Redis in Initial Architecture
- **Context**: The application database is MySQL 8.4, and target hardware is a 2–4 vCPU, 2–4 GB RAM self-hosted box (e.g., TrueNAS / Portainer).
- **Decision**: Store persistent user/guest sessions (SHA-256 hashed tokens) in MySQL via Prisma, and keep ephemeral Socket.IO room bindings and matchmaking queues in memory on the single monolith node.
- **Consequences**: Keeps persistent data in the existing relational database and avoids adding Redis while preserving instant session revocation.

## ADR-004: WXF Ruleset for Xiangqi & Intersections SVG Rendering
- **Context**: Xiangqi repetition rules (perpetual check/chase) and board geometry differ fundamentally from International Chess.
- **Decision**: Adopt the World Xiangqi Federation (WXF) ruleset as the target specification, treat stalemate as a loss for the side without legal moves, and render Xiangqi pieces strictly on 9×10 SVG intersections (`cx, cy`) rather than inside grid squares.

## ADR-005: Dependency Pinning & Parent `node_modules` Isolation on `/mnt/d/work-spaces`
- **Context**: Host inspection found `/mnt/d/work-spaces/node_modules` in the parent directory on a WSL2 `9p` mount (`D:\`).
- **Decision**: Configure `.npmrc` with `save-exact=true`, explicitly declare all direct and peer packages in `package.json`, and commit `pnpm-lock.yaml`.
