# Security Architecture — Chess Arena

## 1. Threat Mitigations

| Threat | Mitigation in Chess Arena |
| :--- | :--- |
| **SQL Injection** | Parameterized queries via Prisma ORM; zero raw string-concatenated SQL. |
| **Cross-Site Scripting (XSS)** | React JSX automatic escaping, strict Content-Security-Policy (CSP) and security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), sanitized user inputs. |
| **Cross-Site Request Forgery (CSRF)** | Per-session cryptographic CSRF token required via `x-csrf-token` header on all mutating HTTP verbs (`POST`, `PUT`, `PATCH`, `DELETE`), paired with `SameSite=Lax` cookies and `Origin` header verification. |
| **Session Hijacking & Fixation** | Opaque random 256-bit session tokens; only SHA-256 `tokenHash` stored in MySQL; `HttpOnly`, `Secure` (in prod), session ID rotated on login/register/password change. |
| **Password Compromise** | Hashed with **Argon2id** (`memoryCost >= 19456 KiB`, `timeCost >= 2`, `parallelism = 1`). |
| **Brute-Force Login** | Sliding-window rate limiter per IP + account identifier on `/api/v1/auth/login` and WebSocket connection bursts. |
| **WebSocket Abuse & Impersonation** | Origin allowlist (`ALLOWED_ORIGINS`), cookie-authenticated socket identity during HTTP handshake, Zod payload validation, per-socket event rate limiting, spectator read-only enforcement. |
| **Illegal Moves & Clock Tampering** | Server validates every move through `src/core/` against DB `currentFen` and computes elapsed time using authoritative server timestamps. |
| **Duplicate Results / Race Conditions** | Optimistic concurrency (`Game.version`), unique `(gameId, ply)` and `(gameId, requestId)` constraints, transactional `ratingProcessed` guard + unique `(gameId, userId)` in `RatingHistory`. |
| **UCI Command Injection & DoS** | `spawn(..., { shell: false })`, strict newline/character validation on FEN/moves, bounded process pool (`ENGINE_MAX_CONCURRENT`), queue cap, and hard `ENGINE_MOVE_TIMEOUT_MS`. |

## 2. Network Isolation

- MySQL binds only to the internal `chess-internal` Docker bridge network in production.
- Stockfish and Pikafish communicate strictly via local OS pipes (`stdin`/`stdout`) inside the non-root `app` container.
- Secrets are injected exclusively through environment variables; `.env` is gitignored.
