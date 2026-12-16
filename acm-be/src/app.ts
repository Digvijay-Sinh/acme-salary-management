import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Application, NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { checkDatabaseHealth } from './config/database';
import { env } from './config/env';
import { NotFoundError } from './errors';
import { errorMiddleware } from './middlewares/error.middleware';
import { requestIdMiddleware } from './middlewares/requestId.middleware';
import apiRoutes from './routes';
import { sendSuccess } from './utils/apiResponse';
import { asyncHandler } from './utils/asyncHandler';
import { logger } from './utils/logger';
import { getQueryTracker } from './utils/requestContext';

export function createApp(): Application {
  const app = express();

  app.set('trust proxy', env.TRUST_PROXY_HOPS);
  app.use(helmet());
  app.use(
    cors({
      origin:
        env.CORS_ORIGIN === '*'
          ? '*'
          : env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
      credentials: true,
    })
  );

  app.use(requestIdMiddleware);
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.use((req: Request, res: Response, next: NextFunction) => {
    const startTime = performance.now();
    res.on('finish', () => {
      const durationMs = Math.round((performance.now() - startTime) * 100) / 100;
      const tracker = getQueryTracker();
      if (tracker) {
        const perf = tracker.getSummary(durationMs);
        logger.info(`${req.method} ${req.originalUrl}`, {
          statusCode: res.statusCode,
          durationMs: perf.totalMs,
          beTimeMs: perf.beTimeMs,
          dbWallTimeMs: perf.dbWallTimeMs,
          dbTotalQueryMs: perf.dbTotalQueryMs,
          dbQueryCount: perf.dbQueryCount,
          bePercent: perf.bePercent,
          dbPercent: perf.dbPercent,
        });
      } else {
        logger.info(`${req.method} ${req.originalUrl}`, {
          statusCode: res.statusCode,
          durationMs,
        });
      }
    });
    next();
  });

  app.get(
    '/health',
    asyncHandler(async (_req: Request, res: Response) => {
      const dbConnected = await checkDatabaseHealth();
      const statusCode = dbConnected ? 200 : 503;

      return sendSuccess(
        res,
        {
          status: dbConnected ? 'healthy' : 'degraded',
          uptime: process.uptime(),
          timestamp: new Date().toISOString(),
          database: dbConnected ? 'connected' : 'disconnected',
        },
        dbConnected ? 'Service is healthy' : 'Service is degraded',
        statusCode
      );
    })
  );

  app.use('/api/v1', apiRoutes);

  app.use((req: Request, _res: Response, next: NextFunction) => {
    next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`, 'ROUTE_NOT_FOUND'));
  });

  app.use(errorMiddleware);

  return app;
}
