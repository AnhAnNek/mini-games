import { describe, expect, it } from 'vitest';
import {
  calculateAuthoritativeClock,
  classifyTimeControl,
  formatClockMs,
} from '@/core/game/clock';
import { TIME_CONTROL_PRESETS } from '@/core/game/types';

describe('Authoritative Game Clock (src/core/game/clock)', () => {
  it('deducts elapsed server time and applies increment on completed move', () => {
    const result = calculateAuthoritativeClock(
      {
        category: 'BLITZ',
        firstRemainingMs: 180_000,
        secondRemainingMs: 180_000,
        incrementMs: 2_000,
        activeTurn: 'FIRST',
        lastTickAtMs: 1_000_000,
      },
      1_004_500,
      true,
    );

    expect(result.timedOutSide).toBeNull();
    expect(result.elapsedMs).toBe(4_500);
    expect(result.firstRemainingMs).toBe(177_500);
    expect(result.secondRemainingMs).toBe(180_000);
  });

  it('detects timeout before applying increment when player clock expires', () => {
    const result = calculateAuthoritativeClock(
      {
        category: 'BULLET',
        firstRemainingMs: 60_000,
        secondRemainingMs: 1_200,
        incrementMs: 1_000,
        activeTurn: 'SECOND',
        lastTickAtMs: 500_000,
      },
      501_200,
      true,
    );

    expect(result.timedOutSide).toBe('SECOND');
    expect(result.secondRemainingMs).toBe(0);
    expect(result.firstRemainingMs).toBe(60_000);
  });

  it('never times out in UNLIMITED mode', () => {
    const result = calculateAuthoritativeClock(
      {
        category: 'UNLIMITED',
        firstRemainingMs: 0,
        secondRemainingMs: 0,
        incrementMs: 0,
        activeTurn: 'FIRST',
        lastTickAtMs: 1000,
      },
      999_999_999,
      true,
    );

    expect(result.timedOutSide).toBeNull();
    expect(result.firstRemainingMs).toBe(0);
  });

  it('classifies all mandatory time controls accurately', () => {
    expect(classifyTimeControl(60_000, 0)).toBe('BULLET');
    expect(classifyTimeControl(120_000, 1_000)).toBe('BULLET');
    expect(classifyTimeControl(180_000, 0)).toBe('BLITZ');
    expect(classifyTimeControl(300_000, 3_000)).toBe('BLITZ');
    expect(classifyTimeControl(600_000, 0)).toBe('RAPID');
    expect(classifyTimeControl(900_000, 10_000)).toBe('RAPID');
    expect(classifyTimeControl(1_800_000, 0)).toBe('CLASSICAL');
    expect(classifyTimeControl(0, 0)).toBe('UNLIMITED');
    expect(TIME_CONTROL_PRESETS.length).toBeGreaterThanOrEqual(12);
  });

  it('formats clock values cleanly for hours, minutes, and low-time tenths', () => {
    expect(formatClockMs(300_000)).toBe('5:00');
    expect(formatClockMs(9_450)).toBe('0:09.4');
    expect(formatClockMs(3_665_000)).toBe('1:01:05');
    expect(formatClockMs(-500)).toBe('0:00.0');
  });
});
