import { z } from 'zod';

const booleanFromEnv = z
  .union([z.boolean(), z.string()])
  .transform((value) => {
    if (typeof value === 'boolean') return value;
    const normalized = value.trim().toLowerCase();
    return normalized === 'true' || normalized === '1' || normalized === 'yes';
  });

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.string().min(1).default('0.0.0.0'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    APP_NAME: z.string().min(1).default('Chess Arena'),
    APP_DOMAIN: z.string().min(1).default('chess.antv.info'),
    APP_ORIGIN: z.string().url().default('http://localhost:3000'),
    ALLOWED_ORIGINS: z.string().default('http://localhost:3000,http://127.0.0.1:3000'),
    TRUST_PROXY: booleanFromEnv.default(false),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),

    DATABASE_URL: z
      .string()
      .min(1)
      .default('mysql://chess_arena:change_me_strong_db_password@localhost:3306/chess_arena'),

    SESSION_SECRET: z
      .string()
      .min(16)
      .default('dev_only_session_secret_do_not_use_in_production'),
    CSRF_SECRET: z
      .string()
      .min(16)
      .default('dev_only_csrf_secret_do_not_use_in_production'),
    SESSION_COOKIE_NAME: z.string().min(1).default('chess_arena_sid'),
    SESSION_TTL_SECONDS: z.coerce.number().int().min(300).default(604800),
    GUEST_SESSION_TTL_SECONDS: z.coerce.number().int().min(300).default(259200),

    STOCKFISH_PATH: z.string().min(1).default('stockfish'),
    PIKAFISH_PATH: z.string().min(1).default('pikafish'),
    PIKAFISH_EVAL_FILE: z.string().default(''),
    ENGINE_THREADS: z.coerce.number().int().min(1).max(16).default(1),
    ENGINE_HASH_MB: z.coerce.number().int().min(8).max(4096).default(32),
    ENGINE_MAX_CONCURRENT: z.coerce.number().int().min(1).max(16).default(1),
    ENGINE_QUEUE_MAX_SIZE: z.coerce.number().int().min(1).max(256).default(32),
    ENGINE_MOVE_TIMEOUT_MS: z.coerce.number().int().min(250).max(60000).default(5000),

    ELO_INITIAL_RATING: z.coerce.number().int().min(100).max(3000).default(1200),
    ELO_K_FACTOR_PROVISIONAL: z.coerce.number().int().min(8).max(64).default(32),
    ELO_K_FACTOR_STANDARD: z.coerce.number().int().min(8).max(64).default(24),
    ELO_K_FACTOR_MASTER: z.coerce.number().int().min(8).max(64).default(16),
    ELO_PROVISIONAL_GAMES: z.coerce.number().int().min(1).max(200).default(30),
    ELO_MASTER_THRESHOLD: z.coerce.number().int().min(1500).max(3000).default(2400),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production') {
      if (data.SESSION_SECRET.includes('dev_only') || data.SESSION_SECRET.length < 32) {
        ctx.addIssue({
          code: 'custom',
          path: ['SESSION_SECRET'],
          message: 'SESSION_SECRET must be at least 32 characters and non-default in production.',
        });
      }
      if (data.CSRF_SECRET.includes('dev_only') || data.CSRF_SECRET.length < 32) {
        ctx.addIssue({
          code: 'custom',
          path: ['CSRF_SECRET'],
          message: 'CSRF_SECRET must be at least 32 characters and non-default in production.',
        });
      }
    }
  });

export type AppEnv = z.infer<typeof envSchema> & {
  allowedOriginsList: string[];
};

export function parseEnv(rawEnv: Record<string, string | undefined>): AppEnv {
  const parsed = envSchema.parse(rawEnv);
  const allowedOriginsList = parsed.ALLOWED_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  if (parsed.NODE_ENV === 'development') {
    allowedOriginsList.push(`http://localhost:${parsed.PORT}`, `http://127.0.0.1:${parsed.PORT}`);
  }

  return {
    ...parsed,
    allowedOriginsList: [...new Set(allowedOriginsList)],
  };
}

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}

export function resetEnvCacheForTest(): void {
  cachedEnv = null;
}
