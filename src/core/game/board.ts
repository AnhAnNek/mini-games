import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { CHESS_INITIAL_FEN } from '../chess';
import { Xiangqi, XIANGQI_INITIAL_FEN, type XiangqiPieceType } from '../xiangqi';
import type { GameVariant } from './types';

export const INITIAL_FEN: Readonly<Record<GameVariant, string>> = {
  CHESS: CHESS_INITIAL_FEN,
  XIANGQI: XIANGQI_INITIAL_FEN,
};

export type BoardPieceType = PieceSymbol | XiangqiPieceType;
export type BoardPiece = { type: BoardPieceType; color: Color };
export type BoardMove = { from: string; to: string };
export type PlayedMove = BoardMove & {
  color: Color;
  captured?: BoardPieceType;
  notation: string;
  before: string;
  after: string;
};

export function boardPosition(variant: GameVariant, fen: string) {
  if (variant === 'XIANGQI') {
    const game = new Xiangqi(fen);
    return {
      pieces: game.board(),
      turn: game.turn(),
      check: game.isCheck(),
      legalTargets: (from: string) => game.legalMoves(from).map((move) => move.to),
    };
  }

  const game = new Chess(fen);
  return {
    pieces: game.board().flat().filter((piece) => piece !== null),
    turn: game.turn(),
    check: game.isCheck(),
    legalTargets: (from: string) => game.moves({ square: from as Square, verbose: true }).map((move) => move.to),
  };
}

export function readGameHistory(variant: GameVariant, initialFen: string, notations: readonly string[]): PlayedMove[] {
  try {
    if (variant === 'XIANGQI') {
      const game = new Xiangqi(initialFen);
      return notations.map((notation) => game.move({ from: notation.slice(0, 2), to: notation.slice(3, 5) }));
    }

    const game = new Chess(initialFen);
    return notations.map((notation) => ({ ...game.move(notation), notation }));
  } catch {
    return [];
  }
}
