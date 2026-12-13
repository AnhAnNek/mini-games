import type { PlayerSide, TimeControlCategory } from './types';

export interface ClockState {
  category: TimeControlCategory;
  firstRemainingMs: number;
  secondRemainingMs: number;
  incrementMs: number;
  activeTurn: PlayerSide;
  lastTickAtMs: number;
}

export interface ClockComputation {
  firstRemainingMs: number;
  secondRemainingMs: number;
  elapsedMs: number;
  timedOutSide: PlayerSide | null;
}

/**
 * Pure server-authoritative clock computation.
 * Never trusts client countdown timers.
 */
export function calculateAuthoritativeClock(
  clock: ClockState,
  nowMs: number,
  applyIncrementOnMove: boolean,
): ClockComputation {
  if (clock.category === 'UNLIMITED') {
    return {
      firstRemainingMs: 0,
      secondRemainingMs: 0,
      elapsedMs: Math.max(0, nowMs - clock.lastTickAtMs),
      timedOutSide: null,
    };
  }

  const elapsedMs = Math.max(0, nowMs - clock.lastTickAtMs);
  let firstRemainingMs = clock.firstRemainingMs;
  let secondRemainingMs = clock.secondRemainingMs;

  if (clock.activeTurn === 'FIRST') {
    const remainingBeforeInc = firstRemainingMs - elapsedMs;
    if (remainingBeforeInc <= 0) {
      return {
        firstRemainingMs: 0,
        secondRemainingMs,
        elapsedMs,
        timedOutSide: 'FIRST',
      };
    }
    firstRemainingMs = applyIncrementOnMove
      ? remainingBeforeInc + clock.incrementMs
      : remainingBeforeInc;
  } else {
    const remainingBeforeInc = secondRemainingMs - elapsedMs;
    if (remainingBeforeInc <= 0) {
      return {
        firstRemainingMs,
        secondRemainingMs: 0,
        elapsedMs,
        timedOutSide: 'SECOND',
      };
    }
    secondRemainingMs = applyIncrementOnMove
      ? remainingBeforeInc + clock.incrementMs
      : remainingBeforeInc;
  }

  return {
    firstRemainingMs,
    secondRemainingMs,
    elapsedMs,
    timedOutSide: null,
  };
}

/**
 * Classifies custom time controls using estimated 40-move total game duration
 * (FIDE / Lichess standard formula: initialSeconds + 40 * incrementSeconds).
 */
export function classifyTimeControl(
  initialTimeMs: number,
  incrementMs: number,
): TimeControlCategory {
  if (initialTimeMs <= 0 && incrementMs <= 0) {
    return 'UNLIMITED';
  }
  const estimatedSeconds = initialTimeMs / 1000 + 40 * (incrementMs / 1000);
  if (estimatedSeconds < 180) return 'BULLET';
  if (estimatedSeconds < 480) return 'BLITZ';
  if (estimatedSeconds < 1500) return 'RAPID';
  return 'CLASSICAL';
}

export function formatClockMs(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms));
  const totalSeconds = Math.floor(clamped / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (clamped < 10_000) {
    const tenths = Math.floor((clamped % 1000) / 100);
    return `0:${String(seconds).padStart(2, '0')}.${tenths}`;
  }

  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const remMinutes = minutes % 60;
    return `${hours}:${String(remMinutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
