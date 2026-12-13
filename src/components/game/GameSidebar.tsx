'use client';

import { useId, useState, type ReactNode } from 'react';
import { ListOrdered, Mic } from 'lucide-react';
import type { GameVariant } from '@/core/game/types';
import { MoveHistory } from './MoveHistory';
import type { GameLocale } from './PlayerCard';

export function GameSidebar({
  title, detail, status, connection, moves, currentPly, locale, variant = 'CHESS', controls, voice, message, hintMessage, hintExplanation, onSelectPly,
}: {
  title: string;
  detail?: string;
  status: string;
  connection?: ReactNode;
  moves: readonly string[];
  currentPly: number;
  locale: GameLocale;
  variant?: GameVariant;
  controls: ReactNode;
  voice?: ReactNode;
  message?: string;
  hintMessage?: string;
  hintExplanation?: string;
  onSelectPly?: (ply: number) => void;
}) {
  const [tab, setTab] = useState<'moves' | 'voice'>('moves');
  const id = useId();
  const currentTab = voice ? tab : 'moves';
  const tabs = voice ? (['moves', 'voice'] as const) : (['moves'] as const);
  return (
    <aside className="game-sidebar game-surface flex min-w-0 flex-col overflow-hidden" aria-label={title}>
      <div className="border-b border-[var(--surface-border)] bg-[var(--surface-card)] md:hidden">{controls}</div>
      <header className="flex flex-wrap items-start justify-between gap-2 px-3 py-3 sm:px-4">
        <div className="min-w-0">
          <h1 className="break-words text-lg font-bold tracking-tight">{title}</h1>
          {detail && <p className="mt-0.5 break-words text-xs text-[var(--text-muted)]">{detail}</p>}
        </div>
        {connection}
        <p role="status" className="w-full text-sm font-medium text-[var(--text-muted)]">{status}</p>
        {hintMessage && (
          <div role="status" className="w-full rounded-lg bg-sky-50 px-3 py-2 text-xs leading-relaxed text-sky-950 dark:bg-sky-950/45 dark:text-sky-100">
            <p className="font-semibold">{hintMessage}</p>
            {hintExplanation && <p className="mt-1">{hintExplanation}</p>}
          </div>
        )}
      </header>
      <div role="tablist" aria-label={locale === 'vi' ? 'Thông tin ván đấu' : 'Game information'} className="flex gap-1 border-y border-[var(--surface-border)] px-2">
        {tabs.map((key) => {
          const selected = currentTab === key;
          const Icon = key === 'moves' ? ListOrdered : Mic;
          const label = key === 'moves' ? (locale === 'vi' ? 'Nước đi' : 'Moves') : (locale === 'vi' ? 'Thoại' : 'Voice');
          return (
            <button
              key={key} id={`${id}-tab-${key}`} type="button" role="tab"
              aria-controls={`${id}-panel-${key}`} aria-selected={selected} tabIndex={selected ? 0 : -1}
              onClick={() => setTab(key)}
              onKeyDown={(event) => {
                if (!voice || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                event.preventDefault();
                const next = event.key === 'Home' ? 'moves' : event.key === 'End' ? 'voice' : key === 'moves' ? 'voice' : 'moves';
                setTab(next);
                document.getElementById(`${id}-tab-${next}`)?.focus();
              }}
              className={`inline-flex min-h-10 items-center gap-1.5 border-b-2 px-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                selected ? 'border-emerald-500 text-emerald-800 dark:text-emerald-300' : 'border-transparent text-[var(--text-muted)]'
              }`}
            >
              <Icon size={16} aria-hidden="true" />{label}
            </button>
          );
        })}
      </div>
      <div hidden={currentTab !== 'moves'} id={`${id}-panel-moves`} role="tabpanel" aria-labelledby={`${id}-tab-moves`} className="game-panel min-h-0 flex-1 flex-col">
        {currentTab === 'moves' && <MoveHistory moves={moves} currentPly={currentPly} locale={locale} variant={variant} onSelectPly={onSelectPly} />}
      </div>
      {voice && (
        <div hidden={currentTab !== 'voice'} id={`${id}-panel-voice`} role="tabpanel" aria-labelledby={`${id}-tab-voice`} className="game-panel min-h-0 flex-1 flex-col justify-center overflow-y-auto p-4">
          {voice}
        </div>
      )}
      {message && <p role="status" className="max-h-24 overflow-y-auto break-words border-t border-[var(--surface-border)] px-3 py-2 text-xs text-amber-800 dark:text-amber-200">{message}</p>}
      <div className="hidden border-t border-[var(--surface-border)] bg-[var(--surface-card)] md:block">{controls}</div>
    </aside>
  );
}
