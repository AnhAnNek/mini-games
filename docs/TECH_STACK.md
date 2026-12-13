# Technology Stack — Chess Arena

## 1. Stack Matrix

| Concern | Choice | Rationale |
| :--- | :--- | :--- |
| Language | TypeScript 5.x (`strict: true`) | End-to-end compile-time safety across domain core, server modules, Socket.IO events, and UI |
| Full-stack Framework | Next.js 16 (App Router) + React 19 | Unified SSR Server Components, typed Route Handlers, fast developer ergonomics, optimized bundles |
| Custom Server & Realtime | Node.js `http` + Socket.IO 4.x | Co-locates persistent WebSockets, authoritative game clocks, matchmaking, and UCI engine pool in one monolith |
| Styling | Tailwind CSS 4.x | Utility-first design tokens, class-based dark/light mode, responsive mobile/tablet/desktop layouts |
| Board Rendering | Native Responsive SVG | Crisp scaling at any DPR, accurate hit-testing for 8×8 Chess squares and 9×10 Xiangqi intersections |
| Database | MySQL 8.4 | ACID transactions, unique constraints, optimistic concurrency, rich indexing |
| ORM | Prisma 6.x | Type-safe queries, declarative schema, reproducible SQL migrations |
| Validation | Zod | Zero-dependency runtime schema validation for HTTP payloads, WS events, and env vars |
| Auth & Hashing | DB Sessions + HTTP-only Cookies + `argon2` (Argon2id) | Immediate server-side session revocation, OWASP-recommended password KDF |
| Chess Rules & AI | `chess.js` + Stockfish (UCI) | Standard FIDE move generation + top open-source Chess engine |
| Xiangqi Rules & AI | Custom TypeScript Xiangqi Core + Pikafish (UCI) | Dedicated WXF ruleset control + Stockfish-derived NNUE Xiangqi engine |
| Unit/Integration Test | Vitest | Fast native TypeScript test runner |
| E2E Test | Playwright | Real browser verification across desktop and mobile viewports |
| Package Manager | `pnpm` (pinned versions) | Deterministic `pnpm-lock.yaml`, strict dependency resolution |
| Deployment | Docker Compose + Nginx | Self-hosted friendly (TrueNAS, Portainer, Cloudflare Tunnel) |

## 2. Explicit Infrastructure Restraint

- **No Redis / Message Brokers initially**: MySQL stores persistent sessions and game history while the single Node.js monolith manages active Socket.IO rooms, matchmaking queues, and UCI child processes in memory.
- **No Microservices / Kubernetes**: Designed cleanly for single-host Docker Compose deployment within 2–4 vCPU and 2–4 GB RAM.
