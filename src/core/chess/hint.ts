import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';

export type ChessHintReason =
  | { kind: 'mate' | 'check' | 'evade-check' | 'center-square' | 'center-control' | 'retreat' | 'stalemate' }
  | { kind: 'castle'; flank: 'king' | 'queen' }
  | { kind: 'capture' | 'promote' | 'develop'; piece: PieceSymbol }
  | { kind: 'attack'; piece: PieceSymbol; square: Square }
  | { kind: 'quiet'; reply?: string };

export interface ChessHint {
  from: Square;
  to: Square;
  notation: string;
  reasons: ChessHintReason[];
}

const values: Record<PieceSymbol, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const mate = 100_000;
const centerSquares = ['d4', 'e4', 'd5', 'e5'] as const;

function explainMove(before: Chess, move: Move, reply?: string): ChessHint {
  const { from, to, san: notation } = move;
  if (notation.endsWith('#')) return { from, to, notation, reasons: [{ kind: 'mate' }] };

  const after = new Chess(move.after);
  if (after.isStalemate()) return { from, to, notation, reasons: [{ kind: 'stalemate' }] };
  const opponent = after.turn();
  const reasons: ChessHintReason[] = [];
  if (before.isCheck()) reasons.push({ kind: 'evade-check' });
  if (move.captured) reasons.push({ kind: 'capture', piece: move.captured });
  if (move.promotion) reasons.push({ kind: 'promote', piece: move.promotion });
  if (move.isKingsideCastle()) reasons.push({ kind: 'castle', flank: 'king' });
  if (move.isQueensideCastle()) reasons.push({ kind: 'castle', flank: 'queen' });
  if (notation.endsWith('+')) reasons.push({ kind: 'check' });

  if (reasons.length === 0) {
    const newlyAttacked = after.board().flat()
      .filter((piece) => piece !== null)
      .filter((piece) => piece.color === opponent && piece.type !== 'k'
        && after.attackers(piece.square, move.color).includes(to)
        && !before.attackers(piece.square, move.color).includes(from))
      .sort((a, b) => values[b.type] - values[a.type])[0];

    if (newlyAttacked) reasons.push({ kind: 'attack', piece: newlyAttacked.type, square: newlyAttacked.square });
    else if (before.isAttacked(from, opponent) && !after.isAttacked(to, opponent)) reasons.push({ kind: 'retreat' });
    else if (centerSquares.some((square) => to === square)) reasons.push({ kind: 'center-square' });
    else if (centerSquares.some((square) => after.attackers(square, move.color).includes(to)
      && !before.attackers(square, move.color).includes(from))) {
      reasons.push({ kind: 'center-control' });
    } else if ((move.piece === 'n' || move.piece === 'b') && from[1] === (move.color === 'w' ? '1' : '8')) {
      reasons.push({ kind: 'develop', piece: move.piece });
    }
  }

  return { from, to, notation, reasons: reasons.length ? reasons : [{ kind: 'quiet', reply }] };
}

function pieceValue(type: PieceSymbol, color: Color, square: Square) {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]);
  const center = 7 - Math.abs(3.5 - file) - Math.abs(4.5 - rank);
  const advancement = color === 'w' ? rank - 2 : 7 - rank;
  const placement = type === 'p' ? advancement * 5 + center * 2
    : type === 'n' || type === 'b' ? center * 5 : 0;
  return values[type] + placement;
}

function evaluatePosition(chess: Chess, side: Color) {
  let score = 0;
  for (const rank of chess.board()) {
    for (const piece of rank) {
      if (!piece) continue;
      score += pieceValue(piece.type, piece.color, piece.square) * (piece.color === side ? 1 : -1);
    }
  }
  return score;
}

/** Evaluates each playable move and one opponent reply without mutating the live game. */
export function suggestChessMove(fen: string): ChessHint | null {
  const chess = new Chess(fen);
  if (chess.isGameOver()) return null;

  const side = chess.turn();
  let best: Move | null = null;
  let bestReply: string | undefined;
  let bestScore = -Infinity;

  for (const move of chess.moves({ verbose: true })) {
    // Current local and online boards promote automatically to a queen.
    if (move.promotion && move.promotion !== 'q') continue;
    if (move.san.endsWith('#')) return explainMove(chess, move);

    const position = new Chess(move.after);
    const replies = position.moves({ verbose: true });
    const baseScore = evaluatePosition(position, side);
    let limitingReply: string | undefined;
    let score = replies.length ? Infinity : 0;

    for (const reply of replies) {
      const captureSquare = reply.isEnPassant() ? `${reply.to[0]}${reply.from[1]}` as Square : reply.to;
      const captureValue = reply.captured ? pieceValue(reply.captured, side, captureSquare) : 0;
      const improvement = pieceValue(reply.promotion ?? reply.piece, reply.color, reply.to)
        - pieceValue(reply.piece, reply.color, reply.from);
      const replyScore = reply.san.endsWith('#') ? -mate : baseScore - captureValue - improvement;
      if (replyScore < score) {
        score = replyScore;
        limitingReply = reply.san;
      }
      if (score <= bestScore) break;
    }

    if (score > bestScore) {
      bestScore = score;
      best = move;
      bestReply = limitingReply;
    }
  }
  return best ? explainMove(chess, best, bestReply) : null;
}
