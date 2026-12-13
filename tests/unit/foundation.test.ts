import { describe, expect, it } from 'vitest';
import { DICTIONARIES, normalizeLocale } from '@/client/i18n/dictionaries';
import { CHESS_BOARD_SPEC, CHESS_INITIAL_FEN } from '@/core/chess';
import { XIANGQI_BOARD_SPEC, XIANGQI_INITIAL_FEN } from '@/core/xiangqi';
import { getLivenessStatus } from '@/modules/health/health.service';

function collectLeafKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const nextKey = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v as Record<string, unknown>, nextKey));
    } else {
      keys.push(nextKey);
    }
  }
  return keys.sort();
}

describe('Localization & Domain Spec Invariants', () => {
  it('maintains 100% key parity between Vietnamese and English dictionaries', () => {
    const viKeys = collectLeafKeys(DICTIONARIES.vi as unknown as Record<string, unknown>);
    const enKeys = collectLeafKeys(DICTIONARIES.en as unknown as Record<string, unknown>);
    expect(viKeys).toEqual(enKeys);
    expect(normalizeLocale('en')).toBe('en');
    expect(normalizeLocale('vi')).toBe('vi');
    expect(normalizeLocale('unknown')).toBe('vi');
  });

  it('enforces distinct board rendering geometry for Chess (squares) vs Xiangqi (intersections)', () => {
    expect(CHESS_BOARD_SPEC).toMatchObject({
      variant: 'CHESS',
      files: 8,
      ranks: 8,
      renderMode: 'SQUARES',
    });
    expect(XIANGQI_BOARD_SPEC).toMatchObject({
      variant: 'XIANGQI',
      files: 9,
      ranks: 10,
      renderMode: 'INTERSECTIONS',
      ruleset: 'WXF',
    });
    expect(CHESS_INITIAL_FEN).toContain('rnbqkbnr');
    expect(XIANGQI_INITIAL_FEN).toContain('rnbakabnr');
  });

  it('reports valid liveness payload', () => {
    const status = getLivenessStatus();
    expect(status.status).toBe('ok');
    expect(status.uptimeSeconds).toBeGreaterThanOrEqual(0);
    expect(Date.parse(status.timestamp)).not.toBeNaN();
  });
});
