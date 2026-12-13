import { Xiangqi, XIANGQI_PIECE_VALUES } from './index';

export function suggestXiangqiMove(fen: string, priorPositions: readonly string[]) {
  const game = new Xiangqi(fen, priorPositions);
  const mover = game.turn();
  const win = mover === 'w' ? 'FIRST_WIN' : 'SECOND_WIN';
  const loss = mover === 'w' ? 'SECOND_WIN' : 'FIRST_WIN';
  const moves = game.legalMoves().sort((a, b) => (a.from + a.to).localeCompare(b.from + b.to));
  let best: { from: string; to: string; notation: string; kind: 'capture' | 'check' | 'quiet' | 'mate' | 'win' } | null = null;
  let bestScore = -Infinity;

  for (const move of moves) {
    const applied = game.move(move);
    const check = game.isCheck();
    const termination = game.termination();
    const gain = applied.captured ? XIANGQI_PIECE_VALUES[applied.captured] : 0;
    const materialRisk = game.legalMoves().reduce((largest, reply) =>
      Math.max(largest, reply.captured ? XIANGQI_PIECE_VALUES[reply.captured] : 0), 0);
    const score = termination?.result === win ? (termination.reason === 'CHECKMATE' ? 1001 : 1000)
      : termination?.result === loss ? -1000
      : termination?.result === 'DRAW' ? 0
      : gain - 1.05 * materialRisk + (check ? 0.25 : 0);
    game.undo();
    if (score <= bestScore) continue;
    best = {
      from: move.from,
      to: move.to,
      notation: applied.notation,
      kind: termination?.result === win ? (termination.reason === 'CHECKMATE' ? 'mate' : 'win')
        : applied.captured ? 'capture' : check ? 'check' : 'quiet',
    };
    bestScore = score;
  }

  return best;
}
