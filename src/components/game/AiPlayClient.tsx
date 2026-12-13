'use client';

import Link from 'next/link';
import { Bot, Swords, UsersRound } from 'lucide-react';
import { INITIAL_FEN } from '@/core/game/board';
import type { GameVariant } from '@/core/game/types';
import { useAppPreferences } from '@/components/providers/AppPreferencesProvider';
import { GameBoard } from './GameBoard';
import { GameSetup } from './GameLayout';

const NO_TARGETS = new Set<string>();
function noop() {}

export function AiPlayClient({ variant }: { variant?: GameVariant }) {
  const { locale, selectedVariant } = useAppPreferences();
  const vi = locale === 'vi';
  const activeVariant = variant ?? selectedVariant;
  const xiangqi = activeVariant === 'XIANGQI';
  const boardLabel = xiangqi ? (vi ? 'Bàn cờ tướng' : 'Xiangqi board') : (vi ? 'Bàn cờ vua' : 'Chess board');

  return (
    <GameSetup title={vi ? 'Đấu với AI' : 'Play against AI'} visual={(
      <div className="grid w-full max-w-sm place-items-center" inert>
        <GameBoard variant={activeVariant} fen={INITIAL_FEN[activeVariant]} selected={null} legalTargets={NO_TARGETS}
          interactive={false} locale={locale} label={boardLabel} onSquare={noop} onDrop={noop} />
      </div>
    )}>
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"><Bot size={22} aria-hidden="true" /></span>
        <div>
          <h2 className="font-semibold">{xiangqi ? 'Pikafish' : 'Stockfish'}</h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {vi ? 'Chế độ đấu với AI chưa khả dụng.' : 'Games against the AI are not available yet.'}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/play/local?variant=${activeVariant.toLowerCase()}`} className="game-primary-button">
          <UsersRound size={16} aria-hidden="true" />{vi ? 'Chơi hai người' : 'Play locally'}
        </Link>
        <Link href={`/play/online?variant=${activeVariant.toLowerCase()}`} className="game-secondary-button">
          <Swords size={16} aria-hidden="true" />{vi ? 'Đấu trực tuyến' : 'Play online'}
        </Link>
      </div>
    </GameSetup>
  );
}
