import { NextFunction, Request, Response } from 'express';
import {
  ConnectionError,
  DatabaseError,
  ForeignKeyConstraintError,
  UniqueConstraintError,
  ValidationError as SequelizeValidationError,
} from 'sequelize';
import { env } from '../config/env';
import {
  AppError,
  BadRequestError,
  ConflictError,
  InternalServerError,
} from '../errors';
import { logger } from '../utils/logger';
import { getRequestId } from '../utils/requestContext';

interface ErrorResponsePayload {
  success: false;
  message: string;
  code: string;
  requestId?: string;
  errors?: unknown;
  importedCount?: number;
  stack?: string;
}

function normalizeError(err: unknown): AppError {
  if (err instanceof AppError) {
    return err;
  }

  if (err instanceof UniqueConstraintError) {
    const fields = err.errors.map((e) => ({
      field: e.path ?? 'unknown',
      message: e.message,
    }));
    return new ConflictError('Duplicate value violates unique constraint', 'UNIQUE_CONSTRAINT_ERROR', fields);
  }

  if (err instanceof SequelizeValidationError) {
    const fields = err.errors.map((e) => ({
      field: e.path ?? 'unknown',
      message: e.message,
    }));
    return new BadRequestError('Database validation failed', 'DATABASE_VALIDATION_ERROR', fields);
  }

  if (err instanceof ForeignKeyConstraintError) {
    return new BadRequestError('Invalid foreign key reference', 'FOREIGN_KEY_CONSTRAINT_ERROR');
  }

  if (err instanceof ConnectionError) {
    return new InternalServerError('Database connection error', 'DATABASE_CONNECTION_ERROR', true);
  }

  if (err instanceof DatabaseError) {
    return new InternalServerError('Database error', 'DATABASE_ERROR', false);
  }

  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    return new BadRequestError('Malformed JSON payload', 'INVALID_JSON');
  }

  const message = err instanceof Error ? err.message : 'Internal Server Error';
  return new InternalServerError(message, 'INTERNAL_SERVER_ERROR', false);
}

export function errorMiddleware(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const appError = normalizeError(err);
  const requestId = req.requestId ?? getRequestId();
  const isDevelopment = env.NODE_ENV === 'development';

  const logMeta = {
    requestId,
    method: req.method,
    path: req.originalUrl,
    statusCode: appError.statusCode,
    errorCode: appError.errorCode,
    isOperational: appError.isOperational,
    stack: err instanceof Error ? err.stack : appError.stack,
  };

  if (appError.statusCode >= 500 || !appError.isOperational) {
    logger.error(appError.message, logMeta);
  } else {
    logger.warn(appError.message, logMeta);
  }

  const shouldMask = !isDevelopment && !appError.isOperational;

  const responseBody: ErrorResponsePayload = {
    success: false,
    message: shouldMask ? 'Internal Server Error' : appError.message,
    code: shouldMask ? 'INTERNAL_SERVER_ERROR' : (appError.errorCode ?? 'INTERNAL_SERVER_ERROR'),
  };

  if (requestId) {
    responseBody.requestId = requestId;
  }

  if (!shouldMask && appError.details !== undefined) {
    responseBody.errors = appError.details;
  }

  if (!shouldMask && appError.errorCode === 'IMPORT_VALIDATION_FAILED') {
    responseBody.importedCount = 0;
  }

  if (isDevelopment) {
    responseBody.stack = err instanceof Error ? err.stack : appError.stack;
  }

  res.status(appError.statusCode).json(responseBody);
}
