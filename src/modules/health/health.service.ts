import fs from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import path from 'node:path';
import { getEnv } from '../../config/env';
import { checkDatabaseHealth } from '../../database/prisma';

export interface EngineBinaryStatus {
  configuredPath: string;
  available: boolean;
}

export interface LivenessPayload {
  status: 'ok';
  app: string;
  uptimeSeconds: number;
  timestamp: string;
}

export interface ReadinessPayload {
  status: 'ready' | 'degraded';
  timestamp: string;
  checks: {
    database: {
      status: 'up' | 'down';
      latencyMs: number;
      error?: string;
    };
    engines: {
      stockfish: EngineBinaryStatus;
      pikafish: EngineBinaryStatus;
    };
  };
}

async function isExecutableAvailable(binarySpec: string): Promise<boolean> {
  if (!binarySpec) return false;

  if (binarySpec.includes('/') || binarySpec.includes('\\')) {
    try {
      await fs.access(binarySpec, fsConstants.X_OK);
      return true;
    } catch {
      return false;
    }
  }

  const envPath = process.env.PATH ?? '';
  const searchDirs = envPath.split(path.delimiter).filter(Boolean);
  for (const dir of searchDirs) {
    try {
      await fs.access(path.join(dir, binarySpec), fsConstants.X_OK);
      return true;
    } catch {
      // continue searching PATH
    }
  }

  return false;
}

export function getLivenessStatus(): LivenessPayload {
  const env = getEnv();
  return {
    status: 'ok',
    app: env.APP_NAME,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };
}

export async function getReadinessStatus(): Promise<ReadinessPayload> {
  const env = getEnv();
  const [dbHealth, stockfishAvailable, pikafishAvailable] = await Promise.all([
    checkDatabaseHealth(),
    isExecutableAvailable(env.STOCKFISH_PATH),
    isExecutableAvailable(env.PIKAFISH_PATH),
  ]);

  return {
    status: dbHealth.connected ? 'ready' : 'degraded',
    timestamp: new Date().toISOString(),
    checks: {
      database: {
        status: dbHealth.connected ? 'up' : 'down',
        latencyMs: dbHealth.latencyMs,
        ...(dbHealth.error ? { error: dbHealth.error } : {}),
      },
      engines: {
        stockfish: {
          configuredPath: env.STOCKFISH_PATH,
          available: stockfishAvailable,
        },
        pikafish: {
          configuredPath: env.PIKAFISH_PATH,
          available: pikafishAvailable,
        },
      },
    },
  };
}
