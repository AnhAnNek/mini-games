# Game Rules Specification — Chess Arena

## 1. International Chess (Cờ vua — FIDE Standard)

Implemented in `src/core/chess/` backed by `chess.js` plus Chess Arena FIDE draw-claim extensions.

### 1.1 Board & Representation
- **Grid**: 8 files (`a`–`h`) × 8 ranks (`1`–`8`), pieces rendered **inside squares**.
- **Sides**: `FIRST` = White (`w`), `SECOND` = Black (`b`).
- **Serialization**: Standard 6-field FEN and standard Algebraic Notation (SAN) / PGN.

### 1.2 Movement & Special Rules
- Standard movement for King, Queen, Rook, Bishop, Knight, and Pawn.
- **Castling**: Kingside (`O-O`) and Queenside (`O-O-O`), prohibited if King/Rook moved, path occupied, or King starts/crosses/lands in check.
- **En Passant**: Legal only immediately following an opposing pawn's two-square advance.
- **Pawn Promotion**: Mandatory upon reaching rank `8` (White) or `1` (Black); player selects `q`, `r`, `b`, or `n` (never auto-queen silently without choice in UI).

### 1.3 Termination & Draw Distinction (FIDE)
- **Checkmate**: Side to move is in check with zero legal moves → opponent wins.
- **Stalemate**: Side to move is *not* in check with zero legal moves → **Automatic Draw**.
- **Insufficient Material**: `K vs K`, `K+B vs K`, `K+N vs K`, `K+B vs K+B` (same color bishops) → **Automatic Draw**. Timeout against an opponent who has insufficient mating material awards a **Draw** rather than a win on time.
- **Repetition**:
  - **Threefold Repetition**: **Claimable Draw** (player may claim before/with move).
  - **Fivefold Repetition**: **Automatic Draw** enforced immediately by server.
- **Half-move Clock**:
  - **50-Move Rule** (100 half-moves without pawn move or capture): **Claimable Draw**.
  - **75-Move Rule** (150 half-moves): **Automatic Draw** (unless the 150th half-move delivers checkmate).

---

## 2. Chinese Chess / Xiangqi (Cờ tướng)

Local and private online games use the TypeScript engine in `src/core/xiangqi/`. The movement rules follow the [World Xiangqi Rules](https://www.wxf-xiangqi.org/images/wxf-rules/2018_World_XiangQi_Rules_English2018.pdf).

### 2.1 Board & Representation
- **Grid**: 9 files (`a`–`i` or files `1`–`9`) × 10 ranks (`0`–`9`), **90 intersections**. Pieces render **on intersections**, never inside grid cells.
- **River**: Between rank `4` (Red side) and rank `5` (Black side).
- **Palaces**: 3×3 intersection boxes spanning files `d`–`f` (`3`–`5`), ranks `0`–`2` (Red) and ranks `7`–`9` (Black), with diagonal lines.
- **Sides**: `FIRST` = Red (`w` / `r`, moves first), `SECOND` = Black (`b`).
- **Initial Xiangqi FEN**: `rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1`.

### 2.2 Piece Movement Rules
1. **General (帥 / 將, `K`/`k`)**: Moves 1 step orthogonally within its 3×3 Palace. **Flying General Rule**: The two Generals may never face each other along the same file with zero intervening pieces; any move creating an unobstructed file between Generals is illegal.
2. **Advisor (仕 / 士, `A`/`a`)**: Moves 1 step diagonally within its 3×3 Palace (5 legal palace points).
3. **Elephant (相 / 象, `B`/`b` or `E`/`e`)**: Moves exactly 2 steps diagonally (`±2, ±2`). **River Restriction**: Cannot cross the river. **Elephant-Eye Blocking**: Illegal if the intermediate diagonal intersection (`±1, ±1`) is occupied.
4. **Horse (傌 / 馬, `N`/`n` or `H`/`h`)**: Moves 1 step orthogonally followed by 1 step outward diagonally. **Horse-Leg Blocking**: Illegal if the adjacent orthogonal intersection is occupied.
5. **Chariot (俥 / 車, `R`/`r`)**: Moves and captures any distance orthogonally along unobstructed intersections.
6. **Cannon (炮 / 砲, `C`/`c`)**: Moves orthogonally without jumping when **not** capturing; to **capture**, it must jump over **exactly one** intervening piece ("screen" / ngòi pháo) of either color onto an enemy piece.
7. **Soldier (兵 / 卒, `P`/`p`)**: Before crossing the river, moves 1 step forward only. After crossing the river, moves 1 step forward or 1 step horizontally (left/right); never moves backward and does not promote on the back rank.

### 2.3 Game results in casual play

- The player with no legal move loses. The result records checkmate if their general is in check and stalemate otherwise.
- On the third occurrence of a position with the same side to move, the engine examines the moves in the repeated sequence. A side that checks throughout the sequence forfeits if the other side does not do the same.
- A unilateral direct chase of the same fleeing piece also forfeits the game. The engine checks legal capture, legal recapture, and the exceptions for generals, soldiers and same-type chases. Equivalent violations and ordinary repetition result in a draw.
- The game is drawn after 120 consecutive plies without a capture. The capture-free counter resets whenever a piece is captured.

Full tournament adjudication remains pending. This includes discovered and mixed chases and the WXF adjustments for checks under the natural move limit.

The board and server use coordinate pairs such as `b0c2`. The move list displays `b0–c2` for a quiet move or `b2×b9` for a capture.
