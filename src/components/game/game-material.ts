import { Chess, type Color, type Move, type PieceSymbol } from 'chess.js';

const values: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export function readChessHistory(notations: string[]): Move[] {
  const game = new Chess();
  for (const notation of notations) {
    try {
      game.move(notation);
    } catch {
      return [];
    }
  }
  return game.history({ verbose: true });
}

export function gameMaterial(fen: string, moves: readonly Move[]) {
  const captures: Record<Color, PieceSymbol[]> = { w: [], b: [] };
  for (const move of moves) {
    if (move.captured) captures[move.color].push(move.captured);
  }
  for (const pieces of Object.values(captures)) pieces.sort((a, b) => values[b] - values[a]);

  let score = 0;
  for (const row of new Chess(fen).board()) {
    for (const piece of row) {
      if (piece) score += values[piece.type] * (piece.color === 'w' ? 1 : -1);
    }
  }
  return { captures, score };
}
