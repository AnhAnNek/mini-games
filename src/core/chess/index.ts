import { Chess } from 'chess.js';
import type { GameResult, PlayerSide, TerminationReason } from '../game/types';

export const CHESS_INITIAL_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const CHESS_BOARD_SPEC = {
  variant: 'CHESS',
  files: 8,
  ranks: 8,
  renderMode: 'SQUARES',
  ruleset: 'FIDE',
} as const;

export interface ChessMoveApplication {
  fenAfter: string;
  uciMove: string;
  notation: string;
  sideToMove: PlayerSide;
  isCheck: boolean;
  termination: { result: GameResult; reason: TerminationReason } | null;
}

export function applyLegalChessMove(input: {
  fen: string;
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}): ChessMoveApplication {
  const chess = new Chess(input.fen);
  const move = chess.move({ from: input.from, to: input.to, promotion: input.promotion });
  let termination: ChessMoveApplication['termination'] = null;

  if (chess.isCheckmate()) {
    termination = { result: chess.turn() === 'w' ? 'SECOND_WIN' : 'FIRST_WIN', reason: 'CHECKMATE' };
  } else if (chess.isDraw()) {
    if (chess.isThreefoldRepetition()) termination = { result: 'DRAW', reason: 'REPETITION' };
    else if (chess.isDrawByFiftyMoves()) termination = { result: 'DRAW', reason: 'FIFTY_MOVE' };
    else if (chess.isInsufficientMaterial()) termination = { result: 'DRAW', reason: 'INSUFFICIENT_MATERIAL' };
    else termination = { result: 'DRAW', reason: 'STALEMATE' };
  }

  return {
    fenAfter: chess.fen(),
    uciMove: `${move.from}${move.to}${move.promotion ?? ''}`,
    notation: move.san,
    sideToMove: chess.turn() === 'w' ? 'FIRST' : 'SECOND',
    isCheck: chess.isCheck(),
    termination,
  };
}
