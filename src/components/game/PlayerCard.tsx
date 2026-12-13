import { UserRound } from 'lucide-react';
import type { PieceSymbol } from 'chess.js';
import { ChessPieceImage } from './ChessPieceImage';
import { GameClock } from './GameClock';

export type GameLocale = 'vi' | 'en';

interface Props {
  color: 'w' | 'b';
  active: boolean;
  captures: readonly PieceSymbol[];
  advantage: number;
  locale: GameLocale;
  identity?: string;
  connection?: { label: string; online: boolean };
  clock?: number | null;
}

const PIECE_LABELS = {
  vi: { p: 'Tốt', n: 'Mã', b: 'Tượng', r: 'Xe', q: 'Hậu', k: 'Vua' },
  en: { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' },
};

export function PlayerCard({ color, active, captures, advantage, locale, identity, connection, clock }: Props) {
  const side = color === 'w' ? (locale === 'vi' ? 'Trắng' : 'White') : (locale === 'vi' ? 'Đen' : 'Black');
  const turn = locale === 'vi' ? 'Đến lượt' : 'To move';

  return (
    <div aria-current={active || undefined} className={`game-player flex min-h-14 items-center gap-2 rounded-lg border px-2 py-1.5 sm:gap-3 sm:px-3 ${
      active
        ? 'border-emerald-500/55 bg-emerald-50 dark:bg-emerald-950/45'
        : 'border-transparent bg-[var(--surface-card)]'
    }`}>
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--surface-elevated)] text-[var(--text-muted)] sm:size-9" aria-hidden="true">
        <UserRound size={17} strokeWidth={1.8} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="truncate text-sm font-bold">{identity ?? side}</span>
          {identity && <span className="rounded bg-[var(--surface-elevated)] px-1.5 text-xs text-[var(--text-muted)]">{side}</span>}
          {active && <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">{turn}</span>}
        </div>
        {(connection || captures.length > 0 || advantage > 0) && <div className="flex min-h-4 flex-wrap items-center gap-x-2 text-xs text-[var(--text-muted)]">
          {connection && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className={`size-1.5 rounded-full ${connection.online ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {connection.label}
            </span>
          )}
          {captures.length > 0 && (
            <span className="inline-flex max-w-full items-center gap-1" role="img" aria-label={`${locale === 'vi' ? 'Đã bắt' : 'Captured'}: ${captures.map((piece) => PIECE_LABELS[locale][piece]).join(', ')}`}>
              <svg viewBox={`0 0 ${12 + captures.length * 10} 17`} width={12 + captures.length * 10} height={17} className="max-w-full" aria-hidden="true">
                {captures.map((piece, index) => <ChessPieceImage key={index} type={piece} color={color === 'w' ? 'b' : 'w'} x={index * 10} y={0} size={17} />)}
              </svg>
            </span>
          )}
          {advantage > 0 && <span title={locale === 'vi' ? 'Lợi thế vật chất' : 'Material advantage'} className="font-semibold">+{advantage}</span>}
        </div>}
      </div>
      {clock !== undefined && <GameClock ms={clock} active={active} label={side} />}
    </div>
  );
}
