import { describe, it, expect } from 'vitest';
import { AppError } from './AppError';

describe('AppError', () => {
  it('sets statusCode, message, and defaults isOperational to true', () => {
    const error = new AppError({
      statusCode: 400,
      message: 'Invalid input',
      errorCode: 'BAD_REQUEST',
      details: { field: 'salary' },
    });

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(AppError);
    expect(error.name).toBe('AppError');
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe('Invalid input');
    expect(error.isOperational).toBe(true);
    expect(error.errorCode).toBe('BAD_REQUEST');
    expect(error.details).toEqual({ field: 'salary' });
  });

  it('respects explicit isOperational = false', () => {
    const error = new AppError({
      statusCode: 500,
      message: 'Unexpected failure',
      isOperational: false,
    });

    expect(error.isOperational).toBe(false);
  });
});
