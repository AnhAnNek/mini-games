# WebSocket Real-time Protocol — Chess Arena

Private rooms support `CHESS` and `XIANGQI`. Room creation, joins and resume responses identify the variant, so an invite uses the room's board regardless of the joining player's preference. Chess moves use coordinates from `a1` through `h8` and may include promotion. Xiangqi uses `a0` through `i9` and has no promotion.

## 1. Transport & Authentication

- **Library**: Socket.IO v4 mounted on the unified Node.js + Next.js HTTP server (`src/server/main.ts`) with strict origin allowlist (`ALLOWED_ORIGINS`).
- Same-origin polling can omit the `Origin` header. When supplied, the origin must be on the allowlist. Requests without an origin that browsers mark as cross-site are rejected. Guest session authentication still applies after the transport connects.
- **Handshake Auth**: Reads the opaque HTTP-only guest session cookie during the Socket.IO handshake, hashes it with SHA-256, and verifies the database session is active before attaching `sessionId` and `userId` to `socket.data`. Guest sessions are initialized through the CSRF-protected `/api/auth/guest` route.

## 2. Typed Event Catalogue

### Room Lifecycle
- `room:create` (C→S), `room:created` (S→C), and `room:update` (S→C)
- `room:join` (C→S) / `room:joined` (S→C) — private invite links require both the room code and invite token. When an authenticated player opens the same link again, the server restores their existing seat via `room:resumed`.
- `room:resume` (C→S) / `room:resumed` (S→C) — restores a waiting room for its host or a game for its authenticated participant. The tab remembers the room ID. The session cookie identifies the player.
- `room:leave` (C→S)
- Current casual MVP supports private International Chess rooms; public matchmaking, rated games, and Xiangqi are not active yet.

### Matchmaking
- `matchmaking:join` (C→S) — `{ variant, timeControl, isRated, preferredSide }` (ranked requires `isGuest === false`)
- `matchmaking:leave` (C→S)
- `matchmaking:matched` (S→C) — `{ roomId, gameId, side }`

### Authoritative Gameplay
- `game:start` (S→C) — initial FEN, clocks, version `0`, participants
- `game:move` (C→S) — `{ gameId, expectedVersion, requestId, from, to, promotion? }`
- `game:move:accepted` (S→C) — `{ gameId, version, ply, move, currentFen, clocks, checkState }`
- `game:move:rejected` (S→C) — `{ gameId, requestId, code, message, currentVersion }`
- `game:state` (S→C) — full authoritative snapshot (used on initial join & `game:reconnect`)
- `game:clock` (S→C) — periodic & transition server clock sync (`firstRemainingMs`, `secondRemainingMs`, `serverTimestamp`)
- `game:resign` (C→S)
- `game:draw:offer` (C→S & S→C), `game:draw:accept` (C→S), `game:draw:reject` (C→S & S→C)
- `game:finish` (S→C) — `{ gameId, result, terminationReason, ratingChanges? }`
- `game:rematch` (C→S & S→C)

### Voice Chat
- `voice:ready` (C→S) registers the microphone for an authenticated participant in an active online game. `voice:leave` cancels that registration. `voice:error` (S→C) reports that a registration was rejected.
- `voice:start` (S→C) assigns a fresh call ID when both players have registered. `voice:signal` (C↔S) relays offers, answers, and ICE candidates only between the two sockets in that call.
- `voice:peer-left` (S→C) closes the old call when a player leaves, disconnects, or replaces their registration. The other player keeps their microphone enabled, so the call can resume once the returning player enables theirs again.
- Audio streams go peer-to-peer; the app server only relays signaling. STUN is configured for connectivity discovery; restrictive networks may require a TURN service.

### Spectators & AI Engine Events
- `spectator:join` (C→S), `spectator:leave` (C→S)
- `engine:thinking` (S→C), `engine:result` (S→C), `engine:error` (S→C)

## 3. Nine-Step Authoritative Move Pipeline

Every `game:move` event executes in strict sequence:
1. **Authenticate** socket actor from the verified server-side guest session.
2. **Authorize** participant belongs to `gameId` and is not a spectator.
3. **Verify Game Status** (`status === 'ACTIVE'`).
4. **Verify Turn** (`participant.side === game.currentTurn`).
5. **Verify Version & Idempotency**: Require `expectedVersion === game.version`; persist a unique `requestId` with the move so duplicate submissions cannot commit twice.
6. **Calculate Elapsed Clock**: `elapsed = now - game.lastMoveAt`. If `remaining - elapsed <= 0`, finalize timeout immediately before applying move.
7. **Validate Move**: Validate International Chess moves with `chess.js` against the stored FEN. Online Xiangqi is not enabled yet.
8. **Persist Transactionally**: Update `Game` (FEN, turn, clocks, version, and termination) and insert `GameMove` in one MySQL transaction. These casual rooms are unrated.
9. **Broadcast**: Emit the accepted move and updated state to both room participants, then `game:finish` if the game ended.
