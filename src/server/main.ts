import http from 'node:http';
import { once } from 'node:events';
import next from 'next';
import { getEnv } from '../config/env';
import { logger } from '../common/logger';
import { disconnectDatabase } from '../database/prisma';
import { attachSocketGateway } from './ws/gateway';

async function bootstrap(): Promise<void> {
  const env = getEnv();
  const dev = env.NODE_ENV !== 'production';

  const app = next({
    dev,
    hostname: env.HOST,
    port: env.PORT,
  });

  const handle = app.getRequestHandler();
  await app.prepare();

  const httpServer = http.createServer((req, res) => {
    void handle(req, res).catch((error: unknown) => {
      logger.error('Unhandled HTTP request error', {
        url: req.url,
        error: error instanceof Error ? error.message : String(error),
      });
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Internal Server Error' }));
      }
    });
  });

  const io = attachSocketGateway(httpServer, env);

  let isShuttingDown = false;
  const shutdown = async (signal: NodeJS.Signals): Promise<void> => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    logger.info('Received shutdown signal, draining connections', { signal });

    const forceExitTimer = setTimeout(() => {
      logger.error('Forced exit after graceful shutdown timeout');
      process.exit(1);
    }, 10_000);
    forceExitTimer.unref();

    await new Promise<void>((resolve) => {
      io.close(() => {
        httpServer.close(() => resolve());
      });
    });

    await disconnectDatabase().catch((err: unknown) => {
      logger.warn('Database disconnect encountered an error during shutdown', {
        error: err instanceof Error ? err.message : String(err),
      });
    });

    logger.info('Chess Arena shut down cleanly');
    process.exit(0);
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));

  const listening = once(httpServer, 'listening');
  httpServer.listen(env.PORT, env.HOST);
  await listening;
  logger.info('Chess Arena server listening', {
    host: env.HOST,
    port: env.PORT,
    mode: env.NODE_ENV,
    domain: env.APP_DOMAIN,
  });
}

bootstrap().catch((error: unknown) => {
  const addressInUse = error instanceof Error && 'code' in error && error.code === 'EADDRINUSE';
  logger.error(addressInUse ? 'The configured port is in use. Set PORT to an available port.' : 'Failed to start Chess Arena server', {
    error: error instanceof Error ? error.stack ?? error.message : String(error),
  });
  process.exit(1);
});
