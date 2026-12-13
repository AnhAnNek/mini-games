# Database Design — Chess Arena

## 1. Overview

Chess Arena uses **MySQL 8.4** managed via **Prisma ORM**. The schema is normalized to third normal form (3NF) while storing authoritative position snapshots (`initialFen`, `currentFen`) and move sequences (`GameMove`) so every game state can be reconstructed, audited, and replayed deterministically.

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Session : "owns"
    User ||--o| UserPreference : "configures"
    User ||--o{ Rating : "holds"
    User ||--o{ RatingHistory : "tracks"
    User ||--o{ UserStatistics : "aggregates"
    User ||--o{ GameParticipant : "plays"
    User ||--o{ AuditLog : "triggers"
    GameRoom ||--o{ Game : "hosts"
    Game ||--o{ GameParticipant : "includes"
    Game ||--o{ GameMove : "records"
    Game ||--o| GameAnalysis : "summarizes"
    Game ||--o{ EngineJob : "schedules"
    Game ||--o{ RatingHistory : "causes"
```

## 3. Core Entities

1. **`User`**: Supports both registered accounts (`isGuest = false`, unique `username`/`email`, `passwordHash` via Argon2id) and ephemeral/persistent guest sessions (`isGuest = true`, generated guest handle). Includes `role` (`USER`, `ADMIN`), `avatarUrl`, `deletedAt` for safe account deletion/anonymization.
2. **`Session`**: Server-side session token hash (`tokenHash`), `userId`, `ipAddress`, `userAgent`, `csrfSecret`, `expiresAt`, `revokedAt`.
3. **`UserPreference`**: 1-to-1 user settings: `language` (`vi` | `en`), `theme` (`dark` | `light`), `preferredVariant` (`CHESS` | `XIANGQI`), `boardTheme`, `pieceTheme`, `soundEnabled`, `autoRotateLocal`, `showCoordinates`.
4. **`GameRoom`**: Public or private lobby (`code` unique 6–8 char alphanumeric, `inviteToken`, `variant`, `isPrivate`, `isRated`, `timeControlType`, `initialTimeMs`, `incrementMs`, `hostUserId`, `status`).
5. **`Game`**:
   - `variant` (`CHESS` | `XIANGQI`), `mode` (`LOCAL` | `AI` | `ONLINE`), `isRated` (`Boolean`)
   - `status` (`WAITING` | `ACTIVE` | `COMPLETED` | `ABORTED`)
   - `initialFen`, `currentFen`, `currentTurn` (`FIRST` | `SECOND` — mapping to White/Red vs Black)
   - `timeControlCategory` (`BULLET` | `BLITZ` | `RAPID` | `CLASSICAL` | `UNLIMITED` | `CUSTOM`)
   - `initialTimeMs`, `incrementMs`, `firstRemainingMs`, `secondRemainingMs`, `lastMoveAt`
   - `version` (`Int`, default 0 — used for **optimistic concurrency control** on every move/state transition)
   - `ratingProcessed` (`Boolean`, default `false` — idempotency guard against duplicate Elo updates)
   - `result` (`FIRST_WIN` | `SECOND_WIN` | `DRAW` | `ABORTED` | `null`)
   - `terminationReason` (`CHECKMATE` | `STALEMATE` | `RESIGNATION` | `TIMEOUT` | `DRAW_AGREEMENT` | `REPETITION` | `FIFTY_MOVE` | `SEVENTY_FIVE_MOVE` | `INSUFFICIENT_MATERIAL` | `PERPETUAL_CHECK` | `PERPETUAL_CHASE` | `ABORTED`)
   - `aiLevel` (`Int?`), `startedAt`, `endedAt`
6. **`GameParticipant`**: Joins `Game` and `User` (or AI slot) by `side` (`FIRST` | `SECOND`), capturing `ratingBefore`, `ratingDelta`, `isAi`, `connectedAt`, `disconnectedAt`. Unique constraint on `(gameId, side)`.
7. **`GameMove`**: Ordered move log with unique `(gameId, ply)`, `side`, `uciMove`, `notation`, `fenAfter`, `remainingTimeMs`, `elapsedMs`, `requestId` (unique per game when provided, preventing duplicate WebSocket submissions), `evaluationCp`, `bestMoveUci`.
8. **`Rating`**: Current Elo per `(userId, variant, timeControlCategory)` unique tuple. Default `rating = 1200`, `gamesPlayed = 0`, `highestRating = 1200`.
9. **`RatingHistory`**: Immutable ledger per rated game: unique `(gameId, userId)` constraint guarantees ratings can never be double-applied for the same match.
10. **`UserStatistics`**: Aggregated `wins`, `draws`, `losses`, `totalGames`, `currentWinStreak`, `bestWinStreak` per `(userId, variant, timeControlCategory)`.
11. **`GameAnalysis`**: Post-game summary (`status`, `firstAccuracy`, `secondAccuracy`, `blunders`, `mistakes`, `inaccuracies`, `evalSeriesJson`, `completedAt`).
12. **`EngineJob`**: Persistent/auditable background analysis tasks (`jobType`, `priority`, `status`, `variant`, `fen`, `depth`, `resultJson`, `error`, `attempts`).
13. **`AuditLog`**: Security and administrative events (`actorUserId`, `action`, `targetType`, `targetId`, `ipAddress`, `metadataJson`, `createdAt`).

## 4. Concurrency & Integrity Guarantees

- **Move Persistence**: Performed via `UPDATE "Game" ... WHERE id = $1 AND version = $2`, incrementing `version = version + 1` inside a Prisma interactive transaction that inserts the `GameMove` row simultaneously.
- **Idempotent Elo Processing**: Rating calculation locks/checks `ratingProcessed = false` and inserts `RatingHistory` rows carrying a `@@unique([gameId, userId])` database constraint inside the same transaction.
