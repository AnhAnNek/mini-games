import { boardPosition, type BoardPieceType, type PlayedMove } from '@/core/game/board';
import type { GameVariant } from '@/core/game/types';
import { XIANGQI_PIECE_VALUES } from '@/core/xiangqi';

const chessValues: Record<BoardPieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0, a: 0, c: 0 };

export function gameMaterial(variant: GameVariant, fen: string, moves: readonly PlayedMove[]) {
  const values: Record<BoardPieceType, number> = variant === 'CHESS'
    ? chessValues : { ...XIANGQI_PIECE_VALUES, q: 0 };
  const captures: Record<'w' | 'b', BoardPieceType[]> = { w: [], b: [] };
  for (const move of moves) {
    if (move.captured) captures[move.color].push(move.captured);
  }
  for (const pieces of Object.values(captures)) pieces.sort((a, b) => values[b] - values[a]);

  const score = boardPosition(variant, fen).pieces.reduce((total, piece) =>
    total + values[piece.type] * (piece.color === 'w' ? 1 : -1), 0);
  return { captures, score };
}
