'use client';

import { useEffect, useState } from 'react';
import { suggestChessMove, type ChessHint } from '@/core/chess/hint';
import { describeChessHint } from './chess-hint-text';

export function useChessHint(fen: string, available: boolean, locale: 'vi' | 'en') {
  const [stored, setStored] = useState<{ fen: string; hint: ChessHint | null } | null>(null);
  const [automatic, setAutomatic] = useState(false);
  const requested = available && stored?.fen === fen;
  const hint = requested ? stored.hint : null;
  const label = locale === 'vi' ? 'Gợi ý nước đi' : 'Move hint';
  const autoLabel = locale === 'vi' ? 'Tự gợi ý mỗi lượt' : 'Automatic hint each turn';
  const message = hint
    ? `${label}: ${hint.notation} (${hint.from} → ${hint.to})`
    : requested ? (locale === 'vi' ? 'Không có nước đi để gợi ý.' : 'No move to suggest.') : '';
  const explanation = hint ? describeChessHint(hint.reasons, locale) : '';

  useEffect(() => {
    if (!automatic || !available || requested) return;
    // Let the board finish its move animation before evaluating the next position.
    const timer = window.setTimeout(() => {
      setStored({ fen, hint: suggestChessMove(fen) });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [automatic, available, fen, requested]);

  function request() {
    if (!available || automatic) return;
    if (requested) {
      setStored(null);
      return;
    }
    setStored({ fen, hint: suggestChessMove(fen) });
  }

  function clear() {
    setStored(null);
  }

  function toggleAutomatic() {
    if (automatic) clear();
    setAutomatic(!automatic);
  }

  return { hint, message, explanation, label, request, clear, automatic, autoLabel, toggleAutomatic };
}
