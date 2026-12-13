'use client';

import { useCallback, useEffect, useState } from 'react';
import type { PlayedMove } from '@/core/game/board';
import type { GameVariant } from '@/core/game/types';
import { suggestChessMove } from '@/core/chess/hint';
import { suggestXiangqiMove } from '@/core/xiangqi/hint';
import { describeChessHint } from './chess-hint-text';

const xiangqiExplanations = {
  vi: {
    capture: 'Bắt quân đối phương và tính đến nước bắt trả.',
    check: 'Chiếu tướng và buộc đối thủ phải hóa giải.',
    quiet: 'Đi nước hợp lệ với ít rủi ro mất quân ngay.',
    mate: 'Chiếu hết trong một nước.',
    win: 'Nước đi này kết thúc ván đấu với phần thắng cho bạn.',
  },
  en: {
    capture: 'Captures material and accounts for an immediate recapture.',
    check: 'Gives check and forces a reply.',
    quiet: 'Makes a legal move with low immediate material risk.',
    mate: 'Delivers checkmate in one move.',
    win: 'This move ends the game with a win.',
  },
};

export function useMoveHint(
  variant: GameVariant,
  fen: string,
  history: readonly PlayedMove[],
  available: boolean,
  locale: 'vi' | 'en',
) {
  const [stored, setStored] = useState<{
    fen: string;
    hint: ReturnType<typeof suggestChessMove> | ReturnType<typeof suggestXiangqiMove>;
  } | null>(null);
  const [automatic, setAutomatic] = useState(false);
  const requested = available && stored?.fen === fen;
  const hint = requested ? stored.hint : null;
  const label = locale === 'vi' ? 'Gợi ý nước đi' : 'Move hint';
  const autoLabel = locale === 'vi' ? 'Tự gợi ý mỗi lượt' : 'Automatic hint each turn';
  const message = hint
    ? `${label}: ${hint.notation} (${hint.from} → ${hint.to})`
    : requested ? (locale === 'vi' ? 'Không có nước đi để gợi ý.' : 'No move to suggest.') : '';
  const explanation = !hint ? '' : 'kind' in hint
    ? xiangqiExplanations[locale][hint.kind] : describeChessHint(hint.reasons, locale);

  const calculate = useCallback(() => {
    const hint = variant === 'XIANGQI'
      ? suggestXiangqiMove(fen, history.map((move) => move.before))
      : suggestChessMove(fen);
    setStored({ fen, hint });
  }, [fen, history, variant]);

  useEffect(() => {
    if (!automatic || !available || requested) return;
    const timer = window.setTimeout(calculate, 180);
    return () => window.clearTimeout(timer);
  }, [automatic, available, calculate, requested]);

  function request() {
    if (!available || automatic) return;
    if (requested) setStored(null);
    else calculate();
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
