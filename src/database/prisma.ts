import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  chessArenaPrisma?: PrismaClient;
};

export const prisma: PrismaClient =
  globalForPrisma.chessArenaPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.chessArenaPrisma = prisma;
}

export interface DatabaseHealthResult {
  connected: boolean;
  latencyMs: number;
  error?: string;
}

export async function checkDatabaseHealth(): Promise<DatabaseHealthResult> {
  const startedAt = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return {
      connected: true,
      latencyMs: Date.now() - startedAt,
    };
  } catch (error: unknown) {
    return {
      connected: false,
      latencyMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : 'Unknown database connectivity error',
    };
  }
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
