import { describe, expect, it } from 'vitest';
import { parseEnv } from '@/config/env';

describe('Environment Configuration (src/config/env)', () => {
  it('applies documented engine and Elo defaults in development', () => {
    const env = parseEnv({
      NODE_ENV: 'development',
      ALLOWED_ORIGINS: 'http://localhost:3000, https://chess.antv.info',
    });

    expect(env.PORT).toBe(3000);
    expect(env.ENGINE_THREADS).toBe(1);
    expect(env.ENGINE_HASH_MB).toBe(32);
    expect(env.ENGINE_MAX_CONCURRENT).toBe(1);
    expect(env.ENGINE_MOVE_TIMEOUT_MS).toBe(5000);
    expect(env.ELO_INITIAL_RATING).toBe(1200);
    expect(env.allowedOriginsList).toEqual([
      'http://localhost:3000',
      'https://chess.antv.info',
    ]);
  });

  it('rejects weak or default secrets in production', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        SESSION_SECRET: 'dev_only_session_secret_do_not_use_in_production',
        CSRF_SECRET: 'short',
      }),
    ).toThrowError(/SESSION_SECRET|CSRF_SECRET/);
  });

  it('accepts strong production secrets and boolean TRUST_PROXY coercion', () => {
    const env = parseEnv({
      NODE_ENV: 'production',
      TRUST_PROXY: 'true',
      SESSION_SECRET: 'a'.repeat(40),
      CSRF_SECRET: 'b'.repeat(40),
    });

    expect(env.NODE_ENV).toBe('production');
    expect(env.TRUST_PROXY).toBe(true);
  });
});
