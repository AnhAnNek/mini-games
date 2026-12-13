export type GameVariant = 'CHESS' | 'XIANGQI';

export function parseGameVariant(value?: string): GameVariant | undefined {
  if (value === 'chess') return 'CHESS';
  if (value === 'xiangqi') return 'XIANGQI';
}

export type GameMode = 'LOCAL' | 'AI' | 'ONLINE';

/**
 * FIRST = White (International Chess) / Red (Xiangqi)
 * SECOND = Black (both variants)
 */
export type PlayerSide = 'FIRST' | 'SECOND';

export type TimeControlCategory =
  | 'BULLET'
  | 'BLITZ'
  | 'RAPID'
  | 'CLASSICAL'
  | 'UNLIMITED'
  | 'CUSTOM';

export type GameResult = 'FIRST_WIN' | 'SECOND_WIN' | 'DRAW' | 'ABORTED';

export type TerminationReason =
  | 'CHECKMATE'
  | 'STALEMATE'
  | 'RESIGNATION'
  | 'TIMEOUT'
  | 'DRAW_AGREEMENT'
  | 'REPETITION'
  | 'FIFTY_MOVE'
  | 'SEVENTY_FIVE_MOVE'
  | 'SIXTY_MOVE'
  | 'INSUFFICIENT_MATERIAL'
  | 'PERPETUAL_CHECK'
  | 'PERPETUAL_CHASE'
  | 'ABORTED';

export interface TimeControlPreset {
  id: string;
  label: string;
  category: TimeControlCategory;
  initialTimeMs: number;
  incrementMs: number;
}

export const TIME_CONTROL_PRESETS: readonly TimeControlPreset[] = [
  { id: 'bullet-1-0', label: '1+0', category: 'BULLET', initialTimeMs: 60_000, incrementMs: 0 },
  { id: 'bullet-2-1', label: '2+1', category: 'BULLET', initialTimeMs: 120_000, incrementMs: 1_000 },
  { id: 'blitz-3-0', label: '3+0', category: 'BLITZ', initialTimeMs: 180_000, incrementMs: 0 },
  { id: 'blitz-3-2', label: '3+2', category: 'BLITZ', initialTimeMs: 180_000, incrementMs: 2_000 },
  { id: 'blitz-5-0', label: '5+0', category: 'BLITZ', initialTimeMs: 300_000, incrementMs: 0 },
  { id: 'blitz-5-3', label: '5+3', category: 'BLITZ', initialTimeMs: 300_000, incrementMs: 3_000 },
  { id: 'rapid-10-0', label: '10+0', category: 'RAPID', initialTimeMs: 600_000, incrementMs: 0 },
  { id: 'rapid-10-5', label: '10+5', category: 'RAPID', initialTimeMs: 600_000, incrementMs: 5_000 },
  { id: 'rapid-15-10', label: '15+10', category: 'RAPID', initialTimeMs: 900_000, incrementMs: 10_000 },
  { id: 'classical-30-0', label: '30+0', category: 'CLASSICAL', initialTimeMs: 1_800_000, incrementMs: 0 },
  { id: 'classical-30-20', label: '30+20', category: 'CLASSICAL', initialTimeMs: 1_800_000, incrementMs: 20_000 },
  { id: 'unlimited', label: '∞', category: 'UNLIMITED', initialTimeMs: 0, incrementMs: 0 },
] as const;

export interface MoveInput {
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export interface MoveDescriptor {
  from: string;
  to: string;
  uci: string;
  notation: string;
  piece: string;
  captured?: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export interface TerminationState {
  isGameOver: boolean;
  result: GameResult | null;
  reason: TerminationReason | null;
  claimableDrawReasons: TerminationReason[];
}

export interface MoveOutcome {
  accepted: boolean;
  errorCode?: string;
  move?: MoveDescriptor;
  fenAfter?: string;
  isCheck?: boolean;
  termination?: TerminationState;
}

export interface IGameEngine {
  readonly variant: GameVariant;
  loadPosition(fen?: string): void;
  exportFen(): string;
  getTurn(): PlayerSide;
  getLegalMoves(from?: string): MoveDescriptor[];
  validateAndApplyMove(input: MoveInput): MoveOutcome;
  isInCheck(side?: PlayerSide): boolean;
  getGameTermination(): TerminationState;
}
