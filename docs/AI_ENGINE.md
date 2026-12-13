# AI Engine Integration — Chess Arena

## 1. Supported UCI Engines

- **International Chess**: **Stockfish** (UCI protocol).
- **Chinese Chess (Xiangqi)**: **Pikafish** (UCI protocol with NNUE file `pikafish.nnue`).

## 2. Common UCI Adapter & Process Pool

Located in `src/modules/engines/`:

- **OS Process Isolation**: Engines run as child OS processes spawned with `child_process.spawn(binaryPath, [], { shell: false, stdio: 'pipe' })`. Never blocks the Node.js event loop; stdout lines are parsed asynchronously via non-blocking stream readers.
- **Bounded Pool & Priority Queue**:
  - Pool size bounded by `ENGINE_MAX_CONCURRENT` (default `1` per variant on small 2–4 vCPU hosts).
  - Bounded priority queue (`ENGINE_QUEUE_MAX_SIZE`, default `32`): **Priority 1 = Active Gameplay moves**, **Priority 2 = Interactive Hints**, **Priority 3 = Background Post-Game Analysis**. If full, background requests reject gracefully with `503 ENGINE_BUSY`.
- **Resource Controls**:
  - `setoption name Threads value ${ENGINE_THREADS}` (default `1`)
  - `setoption name Hash value ${ENGINE_HASH_MB}` (default `32`)
  - Per-search hard deadline `ENGINE_MOVE_TIMEOUT_MS` (default `5000` ms): sends `stop`, falls back to process restart if unresponsive within grace window.
- **Safety & Move Verification**:
  - FEN and UCI move lists passed to `position fen ... moves ...` are strictly validated against regex/character whitelists (rejecting newlines `\r`/`\n` to prevent UCI command injection).
  - Every `bestmove` returned by Stockfish or Pikafish is validated through `ChessEngine` or `XiangqiEngine` before being applied or sent to clients.

## 3. Difficulty Mapping (Levels 1–10)

Stockfish and Pikafish do not expose identical UCI options (e.g., Stockfish supports `Skill Level` 0–20 and `UCI_LimitStrength`/`UCI_Elo`, whereas Pikafish builds vary in `Skill Level` / `MultiPV` support). Each adapter probes `uci` option declarations at startup and applies variant-specific difficulty profiles:

| Level | Target Strength | Stockfish Strategy | Pikafish Strategy |
| :--- | :--- | :--- | :--- |
| 1–2 | Beginner | `Skill Level` 0–3, `depth 1–2`, `movetime 150ms` | `MultiPV 4` (if supported) + controlled suboptimal selection, `depth 1–2`, `movetime 150ms` |
| 3–4 | Casual | `Skill Level` 5–8, `depth 3–5`, `movetime 300ms` | `Skill Level` (if advertised) or `depth 3–4`, `movetime 300ms` |
| 5–6 | Intermediate | `Skill Level` 10–13, `depth 6–9`, `movetime 600ms` | `depth 6–8`, `movetime 600ms` |
| 7–8 | Advanced | `Skill Level` 15–18, `depth 10–13`, `movetime 1200ms` | `depth 10–12`, `movetime 1200ms` |
| 9–10 | Master / Max | `Skill Level` 20, `depth 15–18+`, `movetime` up to user/server cap | Full strength NNUE, `depth 14–18`, `movetime` up to user/server cap |
