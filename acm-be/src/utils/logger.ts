import path from 'node:path';
import fs from 'node:fs';
import winston from 'winston';
import { env } from '../config/env';
import { getRequestId } from './requestContext';

const logsDir = path.resolve(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const injectRequestId = winston.format((info) => {
  const requestId = getRequestId();
  if (requestId && !info.requestId) {
    info.requestId = requestId;
  }
  return info;
});

const devFormat = winston.format.combine(
  injectRequestId(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
  winston.format.errors({ stack: true }),
  winston.format.colorize(),
  winston.format.printf(({ timestamp, level, message, requestId, stack, ...meta }) => {
    const reqTag = requestId ? ` [req:${requestId}]` : '';
    const metaKeys = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    const stackPart = stack ? `\n${stack}` : '';
    return `${timestamp} ${level}${reqTag}: ${message}${metaKeys}${stackPart}`;
  })
);

const prodFormat = winston.format.combine(
  injectRequestId(),
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  defaultMeta: { service: 'acm-be' },
  format: env.NODE_ENV === 'production' ? prodFormat : devFormat,
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      format: prodFormat,
    }),
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      format: prodFormat,
    }),
  ],
});

export async function closeLogger(): Promise<void> {
  await new Promise<void>((resolve) => {
    logger.on('finish', () => resolve());
    logger.end();
  });
}
