import { AppError } from './AppError';

export { AppError, AppErrorOptions } from './AppError';

export class BadRequestError extends AppError {
  constructor(message = 'Bad Request', errorCode = 'BAD_REQUEST', details?: unknown) {
    super({ statusCode: 400, message, errorCode, isOperational: true, details });
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized', errorCode = 'UNAUTHORIZED', details?: unknown) {
    super({ statusCode: 401, message, errorCode, isOperational: true, details });
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden', errorCode = 'FORBIDDEN', details?: unknown) {
    super({ statusCode: 403, message, errorCode, isOperational: true, details });
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found', errorCode = 'NOT_FOUND', details?: unknown) {
    super({ statusCode: 404, message, errorCode, isOperational: true, details });
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict', errorCode = 'CONFLICT', details?: unknown) {
    super({ statusCode: 409, message, errorCode, isOperational: true, details });
  }
}

export class InternalServerError extends AppError {
  constructor(
    message = 'Internal Server Error',
    errorCode = 'INTERNAL_SERVER_ERROR',
    isOperational = false,
    details?: unknown
  ) {
    super({ statusCode: 500, message, errorCode, isOperational, details });
  }
}
