import { Options, Sequelize } from 'sequelize';
import { env } from './env';
import { logger } from '../utils/logger';
import { getQueryTracker } from '../utils/requestContext';

const useSsl = env.DB_SSL || (env.NODE_ENV === 'production' && Boolean(env.DATABASE_URL));

function handleSequelizeLog(sql: string, timingMs?: number): void {
  if (env.DB_LOGGING) {
    logger.debug(sql, timingMs !== undefined ? { durationMs: timingMs } : undefined);
  }

  const tracker = getQueryTracker();
  if (!tracker) {
    return;
  }

  const recorded = tracker.recordQuery(sql, timingMs ?? 0);
  logger.info('DB query executed', {
    route: tracker.route,
    queryIndex: recorded.queryIndex,
    operation: recorded.operation,
    dbDurationMs: recorded.durationMs,
    sqlPreview: recorded.sqlPreview,
  });
}

const commonOptions: Options = {
  dialect: env.DB_DIALECT,
  benchmark: true,
  logging: handleSequelizeLog,
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  ...(useSsl
    ? {
        dialectOptions: {
          ssl: {
            require: true,
            rejectUnauthorized: false,
          },
        },
      }
    : {}),
};

export const sequelize = env.DATABASE_URL
  ? new Sequelize(env.DATABASE_URL, commonOptions)
  : new Sequelize(env.DB_NAME!, env.DB_USER!, env.DB_PASSWORD!, {
      ...commonOptions,
      host: env.DB_HOST,
      port: env.DB_PORT,
    });

export async function connectDatabase(): Promise<void> {
  await sequelize.authenticate();
  logger.info('PostgreSQL connection established successfully');

  if (env.DB_SYNC) {
    await sequelize.sync();
    logger.info('Sequelize models synchronized with database');
  }
}

export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await sequelize.authenticate();
    return true;
  } catch (error) {
    logger.error('Database health check failed', { error });
    return false;
  }
}

export async function closeDatabase(): Promise<void> {
  await sequelize.close();
  logger.info('PostgreSQL connection closed');
}
