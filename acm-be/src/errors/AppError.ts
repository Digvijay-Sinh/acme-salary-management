export interface AppErrorOptions {
  statusCode: number;
  message: string;
  errorCode?: string;
  isOperational?: boolean;
  details?: unknown;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly errorCode?: string;
  public readonly details?: unknown;

  constructor(options: AppErrorOptions) {
    super(options.message);
    Object.setPrototypeOf(this, new.target.prototype);

    this.name = this.constructor.name;
    this.statusCode = options.statusCode;
    this.isOperational = options.isOperational ?? true;
    this.errorCode = options.errorCode;
    this.details = options.details;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}
