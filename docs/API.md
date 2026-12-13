# HTTP & REST API Specification — Chess Arena

## 1. Next.js App Router Pages (SSR)

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Home page: variant picker, game modes, real leaderboard & recent games |
| `GET` | `/play/local` | Public | Local multiplayer board (Chess & Xiangqi, clocks, undo/redo) |
| `GET` | `/play/ai` | Public | Player vs Stockfish / Pikafish (levels 1–10, hints) |
| `GET` | `/play/online` | Guest / Auth | Matchmaking & public/private room lobby |
| `GET` | `/rooms/[code]` | Guest / Auth | Live room / invitation link entry & game board |
| `GET` | `/games/[id]` | Public | Live spectator view or completed game replay & analysis |
| `GET` | `/leaderboard` | Public | Variant & time-control Elo leaderboards |
| `GET` | `/auth/login` | Public | Login page |
| `GET` | `/auth/register` | Public | Registration page |
| `GET` | `/profile/[username]` | Public | Player ratings, win streak, statistics & recent games |
| `GET` | `/settings` | Auth | Preferences, password change & account deletion |
| `GET` | `/admin` | Admin | System diagnostics, engine pool metrics & audit logs |

## 2. Operational Health Endpoints

| Method | Path | Response | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` (aliased at `/health`) | `200 OK` `{ status: "ok", uptimeSeconds, timestamp }` | Container liveness probe |
| `GET` | `/api/health/ready` (aliased at `/health/ready`) | `200 OK` / `503` `{ status, checks: { database, engines } }` | Readiness probe behind Nginx |

## 3. REST JSON Route Handlers (`/api/v1`)

All state-changing endpoints (`POST`, `PATCH`, `PUT`, `DELETE`) verify `x-csrf-token` against the session CSRF token and validate request bodies via Zod schemas.

### Auth & Users
- `POST /api/v1/auth/guest` — Provision or refresh guest session cookie.
- `POST /api/v1/auth/register` — Register account (Argon2id), rotate session cookie.
- `POST /api/v1/auth/login` — Authenticate (rate-limited), rotate session cookie.
- `POST /api/v1/auth/logout` — Revoke server session and clear cookie.
- `POST /api/v1/auth/password` — Change password and revoke other active sessions.
- `GET /api/v1/users/me` — Current session identity & preferences.
- `PATCH /api/v1/users/me/preferences` — Update language (`vi`/`en`), theme (`dark`/`light`), board/piece theme.
- `DELETE /api/v1/users/me` — Delete/anonymize account and revoke sessions.

### Games, Rooms, Rankings & Analysis
- `POST /api/v1/rooms` — Create public/private room (`variant`, `timeControl`, `isRated`, `preferredColor`).
- `GET /api/v1/rooms` — List open public rooms.
- `POST /api/v1/games/ai` — Start a Player vs AI game (`variant`, `level`, `playerSide`, `thinkTimeMs`).
- `POST /api/v1/games/[id]/ai-move` — Request AI move or hint (blocked for ranked online games).
- `GET /api/v1/games/[id]` — Fetch game metadata, moves, FEN/PGN export.
- `POST /api/v1/games/import` — Import FEN or PGN/WXF for replay/analysis.
- `POST /api/v1/games/[id]/analyze` — Enqueue asynchronous post-game engine analysis.
- `GET /api/v1/rankings` — Query paginated leaderboard by `variant` and `timeControlCategory`.
