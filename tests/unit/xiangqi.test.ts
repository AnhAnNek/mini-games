import { describe, expect, it } from 'vitest';
import { INITIAL_FEN, readGameHistory } from '@/core/game/board';
import { applyLegalXiangqiMove, Xiangqi, XIANGQI_FILES, XIANGQI_INITIAL_FEN } from '@/core/xiangqi';
import { suggestXiangqiMove } from '@/core/xiangqi/hint';

function fen(pieces: Record<string, string>, turn = 'w', halfmoves = 0) {
  const board: Record<string, string> = { d0: 'K', e9: 'k', ...pieces };
  const rows = Array.from({ length: 10 }, (_, row) =>
    Array.from(XIANGQI_FILES, (file) => board[file + (9 - row)] ?? ' ')
      .join('').replace(/ +/g, (empty) => String(empty.length)));
  return rows.join('/') + ` ${turn} - - ${halfmoves} 1`;
}

function targets(game: Xiangqi, from: string) {
  return game.legalMoves(from).map(({ to }) => to);
}

function repeatCycle(start: string, moves: string[]) {
  const game = new Xiangqi(start);
  for (const uci of moves) game.move({ from: uci.slice(0, 2), to: uci.slice(2) });
  for (const uci of moves.slice(0, -1)) game.move({ from: uci.slice(0, 2), to: uci.slice(2) });
  expect(game.termination()).toBeNull();
  const final = moves.at(-1)!;
  const previousFens = game.history().map(({ before }) => before);
  const from = final.slice(0, 2);
  const to = final.slice(2);

  const onlineMove = applyLegalXiangqiMove(game.fen(), { from, to }, previousFens);
  game.move({ from, to });
  expect(onlineMove.termination).toEqual(game.termination());
  return game.termination();
}

describe('Xiangqi', () => {
  it('roundtrips the starting FEN and replays captures for history and undo', () => {
    const game = new Xiangqi();
    expect(game.fen()).toBe(XIANGQI_INITIAL_FEN);
    expect(game.board()).toHaveLength(32);
    expect(game.legalMoves()).toHaveLength(44);

    const move = game.move({ from: 'b2', to: 'b9' });
    expect(move).toMatchObject({ captured: 'n', notation: 'b2×b9' });
    expect(game.turn()).toBe('b');
    expect(readGameHistory('XIANGQI', INITIAL_FEN.XIANGQI, [move.notation])).toEqual([move]);
    game.undo();
    expect(game.fen()).toBe(XIANGQI_INITIAL_FEN);
    expect(game.history()).toEqual([]);
  });

  it('requires one cannon screen for a capture and a clear lane for a quiet move', () => {
    const game = new Xiangqi(fen({ a2: 'C', a4: 'P', a7: 'r', a8: 'n', i2: 'b' }));
    expect(targets(game, 'a2')).toEqual(expect.arrayContaining(['a1', 'a3', 'a7']));
    expect(targets(game, 'a2')).not.toContain('a5');
    expect(targets(game, 'a2')).not.toContain('a8');
    expect(targets(game, 'a2')).not.toContain('i2');
  });

  it('blocks a horse leg and elephant eye and keeps the elephant south of the river', () => {
    const game = new Xiangqi(fen({ b2: 'N', b3: 'P', g4: 'B', h3: 'P' }));
    expect(targets(game, 'b2')).not.toContain('c4');
    expect(targets(game, 'b2')).toEqual(expect.arrayContaining(['a0', 'c0', 'd1']));
    expect(targets(game, 'g4')).toEqual(['e2']);
  });

  it('keeps the general and advisor in the palace and bars exposing the two generals', () => {
    const game = new Xiangqi(fen({ d0: ' ', e0: 'K', d1: 'A', e4: 'R' }));
    expect(targets(game, 'e0').sort()).toEqual(['d0', 'e1', 'f0']);
    expect(targets(game, 'd1').sort()).toEqual(['e2']);
    expect(targets(game, 'e4')).toContain('e5');
    expect(targets(game, 'e4')).not.toContain('f4');
    expect(() => game.move({ from: 'e4', to: 'f4' })).toThrow();
    expect(() => game.move({ from: 'e4', to: 'e9' })).toThrow();
  });

  it('lets a soldier go sideways only after crossing the river and rejects promotion', () => {
    const game = new Xiangqi(fen({ a4: 'P', c5: 'P', i9: 'P' }));
    expect(targets(game, 'a4')).toEqual(['a5']);
    expect(targets(game, 'c5').sort()).toEqual(['b5', 'c6', 'd5']);
    expect(targets(game, 'i9')).toEqual(['h9']);
    expect(() => game.move({ from: 'c5', to: 'c6', promotion: 'q' })).toThrow();
  });

  it('awards the win on checkmate and on stalemate', () => {
    expect(new Xiangqi(fen({ d8: 'R', f8: 'R' }, 'b')).termination())
      .toEqual({ result: 'FIRST_WIN', reason: 'STALEMATE' });
    expect(new Xiangqi(fen({ d8: 'R', f8: 'R', e7: 'R' }, 'b')).termination())
      .toEqual({ result: 'FIRST_WIN', reason: 'CHECKMATE' });
  });

  it('draws on a quiet threefold repetition', () => {
    expect(repeatCycle(XIANGQI_INITIAL_FEN, ['b0c2', 'h9g7', 'c2b0', 'g7h9']))
      .toEqual({ result: 'DRAW', reason: 'REPETITION' });
  });

  it('forfeits the player who checks or chases throughout the cycle', () => {
    expect(repeatCycle(fen({ f7: 'R' }), ['f7e7', 'e9f9', 'e7f7', 'f9e9']))
      .toEqual({ result: 'SECOND_WIN', reason: 'PERPETUAL_CHECK' });
    expect(repeatCycle(fen({ a2: 'R', b6: 'n' }), ['a2b2', 'b6a4', 'b2a2', 'a4b6']))
      .toEqual({ result: 'SECOND_WIN', reason: 'PERPETUAL_CHASE' });
  });

  it('ends a 120-ply capture-free run and resets the counter after a capture', () => {
    const game = new Xiangqi(fen({ a2: 'R', a4: 'p' }, 'w', 119));
    game.move({ from: 'a2', to: 'a3' });
    expect(game.termination()).toEqual({ result: 'DRAW', reason: 'SIXTY_MOVE' });
    game.undo();
    game.move({ from: 'a2', to: 'a4' });
    expect(game.termination()).toBeNull();
  });

  it('suggests a legal move for either side and recognizes mate in one', () => {
    const start = fen({ d8: 'R', f8: 'R', g7: 'R' });
    const game = new Xiangqi(start);
    const hint = suggestXiangqiMove(start, []);
    expect(hint?.kind).toBe('mate');
    game.move(hint!);
    expect(game.termination()).toEqual({ result: 'FIRST_WIN', reason: 'CHECKMATE' });
    const black = new Xiangqi();
    black.move({ from: 'a3', to: 'a4' });
    expect(() => black.move(suggestXiangqiMove(black.fen(), [])!)).not.toThrow();
  });
});
