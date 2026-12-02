import http from 'node:http';
import { env } from './config/env';
import { closeDatabase, connectDatabase } from './config/database';
import './models';
import { createApp } from './app';
import { closeLogger, logger } from './utils/logger';

let server: http.Server | null = null;
let isShuttingDown = false;

async function shutdown(signal: string, exitCode = 0): Promise<void> {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  logger.info(`Received ${signal}. Starting graceful shutdown...`);

  const forceExitTimer = setTimeout(() => {
    logger.error('Graceful shutdown timed out; forcing exit');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server!.close((err) => {
          if (err) {
            reject(err);
            return;
          }
          resolve();
        });
      });
      logger.info('HTTP server closed');
    }

    await closeDatabase();
    await closeLogger();
    process.exit(exitCode);
  } catch (error) {
    logger.error('Error during graceful shutdown', { error });
    await closeLogger();
    process.exit(1);
  }
}

process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception', {
    message: error.message,
    stack: error.stack,
  });
  void shutdown('uncaughtException', 1);
});

process.on('unhandledRejection', (reason: unknown) => {
  logger.error('Unhandled Promise Rejection', {
    reason: reason instanceof Error ? { message: reason.message, stack: reason.stack } : reason,
  });
  void shutdown('unhandledRejection', 1);
});

process.on('SIGINT', () => {
  void shutdown('SIGINT', 0);
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM', 0);
});

async function bootstrap(): Promise<void> {
  try {
    await connectDatabase();

    const app = createApp();
    server = app.listen(env.PORT, () => {
      logger.info(`Server running on port ${env.PORT} in ${env.NODE_ENV} mode`);
    });
  } catch (error) {
    logger.error('Failed to start server', {
      error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
    });
    await closeDatabase().catch(() => undefined);
    await closeLogger();
    process.exit(1);
  }
}

void bootstrap();
