export const XIANGQI_INITIAL_FEN =
  'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1';

export const XIANGQI_BOARD_SPEC = {
  variant: 'XIANGQI',
  files: 9,
  ranks: 10,
  renderMode: 'INTERSECTIONS',
  ruleset: 'WXF',
} as const;
