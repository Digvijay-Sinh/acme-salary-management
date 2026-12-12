import { Options, Sequelize } from 'sequelize';
import { env } from './env';
import { logger } from '../utils/logger';

const useSsl = env.DB_SSL || (env.NODE_ENV === 'production' && Boolean(env.DATABASE_URL));

const commonOptions: Options = {
  dialect: env.DB_DIALECT,
  logging: env.DB_LOGGING ? (sql: string) => logger.debug(sql) : false,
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
