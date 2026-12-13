# Third-Party Licenses & Compliance — Chess Arena

## 1. Runtime & Framework Libraries

| Component | License | Usage & Notes |
| :--- | :--- | :--- |
| Next.js, React, React DOM | MIT | Full-stack UI, SSR & Route Handlers |
| TypeScript | Apache-2.0 | Compiler & type system |
| Tailwind CSS, Lucide Icons | MIT | Styling & UI iconography |
| Socket.IO / Socket.IO Client | MIT | Real-time WebSocket transport |
| Prisma Client & CLI | Apache-2.0 | ORM & migration tooling |
| `chess.js` | BSD-2-Clause | International Chess move generation & FEN/PGN |
| `argon2` | MIT | Argon2id password hashing |
| `zod` | MIT | Input & configuration validation |
| Vitest, Playwright | MIT / Apache-2.0 | Automated unit, integration & E2E testing |

## 2. AI Engines & Neural Network Weights (GPLv3 Notice)

- **Stockfish**: Licensed under **GNU General Public License v3.0 (GPL-3.0-only or later)**, including default NNUE network weights distributed with official Stockfish releases.
- **Pikafish & `pikafish.nnue`**: Licensed under **GNU General Public License v3.0 (GPL-3.0)** (derived from Stockfish).
- **Compliance Architecture**:
  - Chess Arena communicates with `stockfish` and `pikafish` strictly at arm's length as separate operating system processes over standard text-based **UCI (`stdin`/`stdout`)** pipes—no engine C++ code is linked into the Node.js application binary.
  - When distributing Docker images or self-hosted bundles containing `stockfish`, `pikafish`, or `pikafish.nnue`, you MUST include the GPLv3 license text and corresponding source code links/offers as required by GPLv3 Section 6 (documented in `Dockerfile` and `/licenses/`).

## 3. Chess & Xiangqi SVG Piece Assets

- **International Chess SVG Pieces**: The 12 Staunton designs in `public/pieces/staunton/` are original artwork created for Chess Arena. They use local files and have no third-party attribution requirements.
- **Xiangqi SVG Pieces**: Traditional discs use a 14-glyph subset of Noto Serif TC served locally. The [SIL Open Font License](../public/fonts/xiangqi-noto-serif-tc-OFL.txt) is distributed alongside the font.

## 4. Background Music

`public/sounds/quiet-board.mp3` is an original instrumental loop created for Chess Arena.
