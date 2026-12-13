# Testing Strategy — Chess Arena

## 1. Testing Pyramid

1. **Unit Tests (`tests/unit/**/*.test.ts` — Vitest)**
   - **Game Rules (`src/core/chess`, `src/core/xiangqi`)**: Every piece movement, illegal moves, captures, pins, check, checkmate, castling, en passant, promotion, stalemate (draw in Chess vs loss in Xiangqi), 3-fold/5-fold & 50/75-move rules, horse-leg blocking, elephant-eye blocking, river/palace bounds, flying general, cannon screen, perpetual check & perpetual chase, FEN/PGN serialization.
   - **Clocks & Elo**: Authoritative elapsed time + increment math, timeout edge cases, K-factor & Elo delta accuracy.
   - **UCI Engine Parser & Pool**: Line framing, timeout recovery, candidate move parsing, illegal move rejection.
   - **Config & Security Utilities**: Environment schema validation, CSRF token generation/verification, i18n dictionary completeness.
2. **Integration Tests (`tests/integration/**/*.test.ts` — Vitest)**
   - Session creation/rotation, Argon2id login/registration, rate limiting.
   - Prisma transactional move persistence, optimistic concurrency conflict (`STALE_VERSION`), idempotent `requestId` handling, transactional Elo updates preventing double application.
   - Socket.IO handshake auth, room creation/join, disconnect & reconnect flows.
3. **End-to-End Tests (`tests/e2e/**/*.spec.ts` — Playwright)**
   - Desktop & Mobile responsive viewports.
   - Home page rendering without fake stats, dark/light theme toggle, `vi`/`en` language switching.
   - Guest local multiplayer game (Chess promotion & Xiangqi special moves).
   - User registration/login, Player vs AI match, two-browser-context private room online game, game completion, and replay navigation.

## 2. Running Tests

```bash
pnpm test              # Run Vitest unit suite
pnpm test:watch        # Watch mode during development
pnpm test:integration  # Run DB/WS integration tests
pnpm test:e2e          # Run Playwright browser tests
```

## 3. Anti-Mocking Rule

Tests must exercise real domain logic (`ChessEngine`, `XiangqiEngine`, clock calculators, Elo math, Zod validators, CSRF crypto)—never write tautological tests that only assert a mock was called.
