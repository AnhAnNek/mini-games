import { describe, expect, it } from 'vitest';
import {
  constantTimeEqual,
  createCsrfToken,
  generateOpaqueToken,
  isAllowedOrigin,
  sha256Hex,
  verifyCsrfToken,
} from '@/common/security';

describe('Security Utilities (src/common/security)', () => {
  it('generates distinct high-entropy opaque tokens and deterministic SHA-256 hashes', () => {
    const t1 = generateOpaqueToken(32);
    const t2 = generateOpaqueToken(32);
    expect(t1).not.toBe(t2);
    expect(t1.length).toBeGreaterThanOrEqual(40);
    expect(sha256Hex(t1)).toBe(sha256Hex(t1));
    expect(sha256Hex(t1)).toHaveLength(64);
  });

  it('creates and verifies session-bound HMAC CSRF tokens safely', () => {
    const secret = 'test-csrf-secret-value-at-least-32-chars';
    const sessionId = 'sess_12345';
    const token = createCsrfToken(secret, sessionId);

    expect(verifyCsrfToken(token, secret, sessionId)).toBe(true);
    expect(verifyCsrfToken(token, secret, 'sess_other')).toBe(false);
    expect(verifyCsrfToken(`${token}tampered`, secret, sessionId)).toBe(false);
    expect(verifyCsrfToken('malformed-no-dot', secret, sessionId)).toBe(false);
    expect(verifyCsrfToken(null, secret, sessionId)).toBe(false);
  });

  it('compares strings in constant time and enforces strict origin allowlists', () => {
    expect(constantTimeEqual('abc', 'abc')).toBe(true);
    expect(constantTimeEqual('abc', 'abd')).toBe(false);
    expect(constantTimeEqual('abc', 'abcd')).toBe(false);

    const allowlist = ['https://chess.antv.info', 'http://localhost:3000'];
    expect(isAllowedOrigin('https://chess.antv.info', allowlist)).toBe(true);
    expect(isAllowedOrigin('https://evil.example.com', allowlist)).toBe(false);
    expect(isAllowedOrigin(undefined, allowlist)).toBe(false);
  });
});
