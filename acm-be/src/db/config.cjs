require('dotenv').config();

const databaseUrl = process.env.DATABASE_URL;
const isLocalUrl =
  databaseUrl && (databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1'));
const useSsl =
  process.env.DB_SSL !== 'false' &&
  (process.env.DB_SSL === 'true' ||
    process.env.NODE_ENV === 'production' ||
    Boolean(databaseUrl && !isLocalUrl));

const sslOptions = useSsl
  ? {
      dialectOptions: {
        ssl: {
          require: true,
          rejectUnauthorized: false,
        },
      },
    }
  : {};

const baseConfig = databaseUrl
  ? {
      use_env_variable: 'DATABASE_URL',
      dialect: 'postgres',
      logging: process.env.DB_LOGGING === 'true' ? console.log : false,
      ...sslOptions,
    }
  : {
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'acm_db',
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 5432),
      dialect: 'postgres',
      logging: process.env.DB_LOGGING === 'true' ? console.log : false,
      ...sslOptions,
    };

module.exports = {
  development: baseConfig,
  test: baseConfig,
  production: {
    ...baseConfig,
    logging: false,
  },
};
