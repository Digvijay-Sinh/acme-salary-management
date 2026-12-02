import { Response } from 'express';

export interface ApiSuccessPayload<T> {
  success: true;
  message: string;
  data: T;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  message = 'Success',
  statusCode = 200
): Response<ApiSuccessPayload<T>> {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}
