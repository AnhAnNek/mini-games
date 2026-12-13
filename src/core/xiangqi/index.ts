import type { GameResult, MoveInput, TerminationReason } from '../game/types';

export const XIANGQI_INITIAL_FEN =
  'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1';

export const XIANGQI_BOARD_SPEC = {
  variant: 'XIANGQI',
  files: 9,
  ranks: 10,
  renderMode: 'INTERSECTIONS',
  ruleset: 'WXF',
} as const;

export const XIANGQI_FILES = 'abcdefghi';

export type XiangqiColor = 'w' | 'b';
export type XiangqiPieceType = 'k' | 'a' | 'b' | 'n' | 'r' | 'c' | 'p';
export type XiangqiPiece = { color: XiangqiColor; type: XiangqiPieceType };

type Board = (XiangqiPiece | null)[];
type Termination = { result: GameResult; reason: TerminationReason };
type Position = { board: Board; turn: XiangqiColor; halfmoves: number; fullmove: number };

export interface XiangqiMove {
  from: string;
  to: string;
  color: XiangqiColor;
  piece: XiangqiPieceType;
  captured?: XiangqiPieceType;
  notation: string;
  before: string;
  after: string;
}

const FILES = XIANGQI_BOARD_SPEC.files;
const SIZE = FILES * XIANGQI_BOARD_SPEC.ranks;
const offset = (index: number, dx: number, dy: number) => index + dx + dy * FILES;
const fileOf = (index: number) => index % FILES;
const rankOf = (index: number) => Math.floor(index / FILES);
const opposite = (side: XiangqiColor) => side === 'w' ? 'b' : 'w';
const crossedRiver = (index: number, color: XiangqiColor) => color === 'w' ? rankOf(index) >= 5 : rankOf(index) <= 4;
const inPalace = (index: number, color: XiangqiColor) =>
  fileOf(index) >= 3 && fileOf(index) <= 5 && (color === 'w' ? rankOf(index) <= 2 : rankOf(index) >= 7);
const pieceTypes = new Set<string>(['k', 'a', 'b', 'n', 'r', 'c', 'p']);

export const XIANGQI_PIECE_VALUES: Readonly<Record<XiangqiPieceType, number>> = {
  k: 0, a: 2, b: 2, n: 4, r: 9, c: 4.5, p: 1,
};

function squareIndex(square: string) {
  return /^[a-i][0-9]$/.test(square) ? XIANGQI_FILES.indexOf(square[0]!) + Number(square[1]) * FILES : -1;
}

function squareName(index: number) {
  return `${XIANGQI_FILES[fileOf(index)]}${rankOf(index)}`;
}

function parseFen(fen: string): Position {
  const [placement, side, castling, enPassant, halfmoves, fullmove, extra] = fen.trim().split(/\s+/);
  const ranks = placement?.split('/');
  if (ranks?.length !== 10 || !['w', 'r', 'b'].includes(side ?? '') || castling !== '-' ||
    enPassant !== '-' || !/^\d+$/.test(halfmoves ?? '') || !/^[1-9]\d*$/.test(fullmove ?? '') ||
    !Number.isSafeInteger(Number(halfmoves)) || !Number.isSafeInteger(Number(fullmove)) || extra) {
    throw new Error('Invalid Xiangqi FEN.');
  }

  const board = ranks.reverse().flatMap((rank) => {
    const row: Board = [];
    for (const symbol of rank) {
      if (/^[1-9]$/.test(symbol)) {
        row.push(...Array<null>(Number(symbol)).fill(null));
      } else {
        const normalized = symbol.toLowerCase().replace('h', 'n').replace('e', 'b');
        if (!pieceTypes.has(normalized)) throw new Error('Invalid Xiangqi piece.');
        row.push({ type: normalized as XiangqiPieceType, color: symbol === symbol.toUpperCase() ? 'w' : 'b' });
      }
    }
    if (row.length !== FILES) throw new Error('Invalid Xiangqi rank.');
    return row;
  });

  for (const color of ['w', 'b'] as const) {
    const generals = board.flatMap((piece, index) => piece?.type === 'k' && piece.color === color ? [index] : []);
    if (generals.length !== 1 || !inPalace(generals[0]!, color)) throw new Error('Invalid Xiangqi general.');
  }

  return { board, turn: side === 'b' ? 'b' : 'w', halfmoves: Number(halfmoves), fullmove: Number(fullmove) };
}

function toFen({ board, turn, halfmoves, fullmove }: Position) {
  const ranks = Array.from({ length: 10 }, (_, row) => {
    const rank = board.slice((9 - row) * FILES, (10 - row) * FILES);
    return rank.map((piece) => piece ? (piece.color === 'w' ? piece.type.toUpperCase() : piece.type) : ' ')
      .join('').replace(/ +/g, (spaces) => String(spaces.length));
  });
  return `${ranks.join('/')} ${turn} - - ${halfmoves} ${fullmove}`;
}

function pathScreens(board: Board, from: number, to: number, dx: number, dy: number) {
  const step = Math.sign(dx) + Math.sign(dy) * FILES;
  let screens = 0;
  for (let square = from + step; square !== to; square += step) {
    if (board[square]) screens += 1;
  }
  return screens;
}

function reaches(board: Board, from: number, to: number, piece: XiangqiPiece) {
  if (from === to || board[to]?.color === piece.color) return false;
  const dx = fileOf(to) - fileOf(from);
  const dy = rankOf(to) - rankOf(from);
  const x = Math.abs(dx);
  const y = Math.abs(dy);

  switch (piece.type) {
    case 'k':
      return (x + y === 1 && inPalace(to, piece.color)) ||
        (dx === 0 && board[to]?.type === 'k' && pathScreens(board, from, to, dx, dy) === 0);
    case 'a':
      return x === 1 && y === 1 && inPalace(to, piece.color);
    case 'b':
      return x === 2 && y === 2 && !crossedRiver(to, piece.color) && !board[offset(from, dx / 2, dy / 2)];
    case 'n':
      return x * y === 2 && !board[offset(from, x === 2 ? dx / 2 : 0, y === 2 ? dy / 2 : 0)];
    case 'r':
      return (dx === 0 || dy === 0) && pathScreens(board, from, to, dx, dy) === 0;
    case 'c':
      return (dx === 0 || dy === 0) && pathScreens(board, from, to, dx, dy) === (board[to] ? 1 : 0);
    case 'p':
      return (dx === 0 && dy === (piece.color === 'w' ? 1 : -1)) ||
        (dy === 0 && x === 1 && crossedRiver(from, piece.color));
  }
}

function checked(board: Board, color: XiangqiColor) {
  const general = board.findIndex((piece) => piece?.type === 'k' && piece.color === color);
  return board.some((piece, from) => piece && piece.color !== color && reaches(board, from, general, piece));
}

function movePiece(board: Board, from: number, to: number, piece: XiangqiPiece): Board {
  const next = board.slice();
  next[from] = null;
  next[to] = piece;
  return next;
}

function legal(board: Board, from: number, to: number, piece: XiangqiPiece) {
  return board[to]?.type !== 'k' && reaches(board, from, to, piece) &&
    !checked(movePiece(board, from, to, piece), piece.color);
}

function destinations(board: Board, from: number, piece: XiangqiPiece, firstOnly = false): number[] {
  const squares: number[] = [];
  for (let to = 0; to < SIZE; to += 1) {
    if (!legal(board, from, to, piece)) continue;
    squares.push(to);
    if (firstOnly) break;
  }
  return squares;
}

function resultAgainst(side: XiangqiColor): GameResult {
  return side === 'w' ? 'SECOND_WIN' : 'FIRST_WIN';
}

function positionKey(fen: string) {
  return fen.split(' ', 2).join(' ');
}

function changedSquares(before: Board, after: Board, color: XiangqiColor) {
  const from = before.findIndex((piece, index) => piece?.color === color && !after[index]);
  const to = after.findIndex((piece, index) => piece?.color === color && !before[index]);
  return { from, to };
}

function isChase(before: Board, after: Board, reply: Board, color: XiangqiColor) {
  const { to: attackerSquare } = changedSquares(before, after, color);
  const { from: victimSquare, to: escapeSquare } = changedSquares(after, reply, opposite(color));
  const attacker = after[attackerSquare];
  const victim = after[victimSquare];
  if (!attacker || !victim || escapeSquare < 0 || attacker.type === 'k' || attacker.type === 'p' ||
    victim.type === 'k' || victim.type === attacker.type ||
    (victim.type === 'p' && !crossedRiver(victimSquare, victim.color))) return false;
  if (!legal(after, attackerSquare, victimSquare, attacker) || legal(reply, attackerSquare, escapeSquare, attacker)) {
    return false;
  }
  const captured = movePiece(after, attackerSquare, victimSquare, attacker);
  return !captured.some((piece, from) => piece?.color === victim.color && legal(captured, from, victimSquare, piece));
}

function repetition(fen: string, previousFens: readonly string[]): Termination | null {
  const key = positionKey(fen);
  const matches = previousFens.flatMap((previous, index) => positionKey(previous) === key ? [index] : []);
  if (matches.length < 2) return null;

  const cycleFens = previousFens.slice(matches.at(-2)!);
  const cycle = cycleFens.map(parseFen);
  const checks = { w: true, b: true };
  const chases = { w: true, b: true };
  const targetSquares: Partial<Record<XiangqiColor, number>> = {};

  for (let index = 0; index < cycle.length; index += 1) {
    const before = cycle[index]!;
    const after = cycle[(index + 1) % cycle.length]!;
    const reply = cycle[(index + 2) % cycle.length]!;
    const side = before.turn;
    checks[side] &&= checked(after.board, after.turn);
    if (chases[side]) {
      const target = changedSquares(after.board, reply.board, after.turn);
      chases[side] = (targetSquares[side] === undefined || targetSquares[side] === target.from) &&
        isChase(before.board, after.board, reply.board, side);
      targetSquares[side] = target.to;
    }
  }
  if (checks.w !== checks.b) return { result: resultAgainst(checks.w ? 'w' : 'b'), reason: 'PERPETUAL_CHECK' };
  if (!checks.w && chases.w !== chases.b) {
    return { result: resultAgainst(chases.w ? 'w' : 'b'), reason: 'PERPETUAL_CHASE' };
  }
  return { result: 'DRAW', reason: 'REPETITION' };
}

export class Xiangqi {
  private position: Position;
  private readonly played: XiangqiMove[] = [];
  private previousFens: readonly string[];

  constructor(fen = XIANGQI_INITIAL_FEN, previousFens: readonly string[] = []) {
    this.position = parseFen(fen);
    this.previousFens = previousFens;
  }

  fen() {
    return toFen(this.position);
  }

  turn() {
    return this.position.turn;
  }

  get(square: string) {
    return this.position.board[squareIndex(square)] ?? null;
  }

  board() {
    return this.position.board.flatMap((piece, index) => piece ? [{ ...piece, square: squareName(index) }] : []);
  }

  history() {
    return this.played.slice();
  }

  isCheck() {
    return checked(this.position.board, this.turn());
  }

  termination(): Termination | null {
    const { board, turn, halfmoves } = this.position;
    const hasMove = board.some((piece, index) => piece?.color === turn && destinations(board, index, piece, true).length > 0);
    if (!hasMove) return { result: resultAgainst(turn), reason: this.isCheck() ? 'CHECKMATE' : 'STALEMATE' };
    const previous = [...this.previousFens, ...this.played.map((move) => move.before)];
    const reversible = halfmoves ? previous.slice(-halfmoves) : [];
    return repetition(this.fen(), reversible) ??
      (halfmoves >= 120 ? { result: 'DRAW', reason: 'SIXTY_MOVE' } : null);
  }

  legalMoves(square?: string) {
    const { board, turn } = this.position;
    return board.flatMap((piece, from) => piece?.color === turn && (!square || squareIndex(square) === from)
      ? destinations(board, from, piece).map((to) => ({
        from: squareName(from), to: squareName(to), captured: board[to]?.type,
      }))
      : []);
  }

  move({ from, to, promotion }: MoveInput) {
    const start = squareIndex(from);
    const end = squareIndex(to);
    const captured = this.position.board[end]?.type;
    const piece = this.position.board[start];
    if (promotion || start < 0 || end < 0 || !piece || piece.color !== this.turn() ||
      !legal(this.position.board, start, end, piece)) throw new Error('Illegal Xiangqi move.');

    const before = this.fen();
    this.position = {
      board: movePiece(this.position.board, start, end, piece),
      turn: opposite(piece.color),
      halfmoves: captured ? 0 : this.position.halfmoves + 1,
      fullmove: this.position.fullmove + Number(piece.color === 'b'),
    };
    const entry: XiangqiMove = {
      from, to, color: piece.color, piece: piece.type, captured,
      notation: `${from}${captured ? '×' : '–'}${to}`,
      before, after: this.fen(),
    };
    this.played.push(entry);
    return entry;
  }

  reset() {
    this.position = parseFen(XIANGQI_INITIAL_FEN);
    this.played.length = 0;
    this.previousFens = [];
  }

  undo() {
    const entry = this.played.pop();
    if (entry) this.position = parseFen(entry.before);
  }
}

export function applyLegalXiangqiMove(fen: string, input: MoveInput, previousFens: readonly string[]) {
  const game = new Xiangqi(fen, previousFens);
  const move = game.move(input);
  return {
    fenAfter: move.after,
    uciMove: move.from + move.to,
    notation: move.notation,
    sideToMove: game.turn() === 'w' ? 'FIRST' as const : 'SECOND' as const,
    isCheck: game.isCheck(),
    termination: game.termination(),
  };
}
