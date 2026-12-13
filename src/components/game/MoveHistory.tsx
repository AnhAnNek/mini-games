'use client';

import { memo, useEffect, useRef } from 'react';
import { ListOrdered } from 'lucide-react';
import type { GameVariant } from '@/core/game/types';
import { sideName } from './GamePiece';
import type { GameLocale } from './PlayerCard';

export const MoveHistory = memo(function MoveHistory({
  moves, currentPly, locale, variant, onSelectPly,
}: { moves: readonly string[]; currentPly: number; locale: GameLocale; variant: GameVariant; onSelectPly?: (ply: number) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const current = useRef<HTMLTableCellElement>(null);

  useEffect(() => {
    const scroller = container.current;
    const cell = current.current;
    if (!scroller || !cell) return;
    const relativeTop = cell.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    const headerHeight = scroller.querySelector('thead')?.offsetHeight ?? 0;
    if (relativeTop < headerHeight || relativeTop + cell.offsetHeight > scroller.clientHeight) {
      scroller.scrollTop += relativeTop - headerHeight;
    }
  }, [currentPly, moves.length]);

  if (moves.length === 0) {
    return (
      <div className="flex min-h-28 flex-1 flex-col items-center justify-center gap-2 p-4 text-center text-sm text-[var(--text-muted)]">
        <ListOrdered size={21} aria-hidden="true" />
        <p>{locale === 'vi' ? 'Chưa có nước đi' : 'No moves yet'}</p>
      </div>
    );
  }

  return (
    <div ref={container} tabIndex={0} aria-label={locale === 'vi' ? 'Bảng nước đi' : 'Move list'} className="game-history-scroll min-h-0 flex-1 overflow-y-auto focus-visible:outline-2 focus-visible:outline-emerald-600">
      <table className="w-full table-fixed text-left text-sm">
        <thead className="sticky top-0 z-10 bg-[var(--surface-elevated)] text-xs text-[var(--text-muted)]">
          <tr>
            <th scope="col" className="w-12 px-3 py-2">#</th>
            <th scope="col" className="px-3 py-2">{sideName(variant, 'w', locale)}</th>
            <th scope="col" className="px-3 py-2">{sideName(variant, 'b', locale)}</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: Math.ceil(moves.length / 2) }, (_, row) => (
            <tr key={row} className="even:bg-[var(--surface-bg)]">
              <th scope="row" className="px-3 py-2 font-normal tabular-nums text-[var(--text-muted)]">{row + 1}</th>
              {[row * 2, row * 2 + 1].map((index) => {
                const selected = currentPly === index + 1;
                const notation = moves[index];
                const side = sideName(variant, index % 2 === 0 ? 'w' : 'b', locale);
                return (
                  <td key={index} ref={selected ? current : undefined} aria-current={selected || undefined} className={selected ? 'bg-emerald-100 font-bold text-emerald-900 dark:bg-emerald-900/55 dark:text-emerald-100' : ''}>
                    {notation && onSelectPly ? (
                      <button
                        type="button"
                        aria-label={`${locale === 'vi' ? 'Xem nước' : 'Review move'} ${row + 1}, ${side}: ${notation}`}
                        aria-pressed={selected}
                        onClick={() => onSelectPly(index + 1)}
                        className="block min-h-9 w-full break-words px-3 py-2 text-left transition-colors hover:bg-emerald-500/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-600"
                      >
                        {notation}
                      </button>
                    ) : notation && <span className="block px-3 py-2">{notation}</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
