'use client';

import Link from 'next/link';
import { Bot, Swords, UsersRound } from 'lucide-react';
import type { Square } from 'chess.js';
import { CHESS_INITIAL_FEN } from '@/core/chess';
import { useAppPreferences } from '@/components/providers/AppPreferencesProvider';
import { XiangqiBoardPreviewSvg } from '@/components/ui/VariantPreviewSvg';
import { ChessBoard } from './ChessBoard';
import { GameSetup } from './GameLayout';

const NO_TARGETS = new Set<Square>();
function noop() {}

export function AiPlayClient() {
  const { locale, selectedVariant } = useAppPreferences();
  const vi = locale === 'vi';
  const xiangqi = selectedVariant === 'XIANGQI';

  return (
    <GameSetup title={vi ? 'Đấu với AI' : 'Play against AI'} visual={(
      <div className="grid w-full max-w-sm place-items-center" inert>
        {xiangqi ? <XiangqiBoardPreviewSvg /> : (
          <ChessBoard fen={CHESS_INITIAL_FEN} selected={null} legalTargets={NO_TARGETS} interactive={false}
            locale={locale} label={vi ? 'Bàn cờ vua' : 'Chess board'} onSquare={noop} onDrop={noop} />
        )}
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
        <Link href="/play/local" className="game-primary-button">
          <UsersRound size={16} aria-hidden="true" />{vi ? 'Chơi hai người' : 'Play locally'}
        </Link>
        <Link href="/play/online" className="game-secondary-button">
          <Swords size={16} aria-hidden="true" />{vi ? 'Đấu trực tuyến' : 'Play online'}
        </Link>
      </div>
    </GameSetup>
  );
}
