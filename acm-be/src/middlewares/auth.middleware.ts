import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors';
import { authService } from '../services/auth.service';
import { setRequestUserId } from '../utils/requestContext';

export const ACCESS_TOKEN_COOKIE = 'accessToken';
export const REFRESH_TOKEN_COOKIE = 'refreshToken';

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = req.cookies?.[ACCESS_TOKEN_COOKIE] as string | undefined;
    if (!token) {
      next(new UnauthorizedError('Authentication required', 'AUTH_REQUIRED'));
      return;
    }

    const user = await authService.verifyAccessToken(token);
    req.user = user;
    setRequestUserId(user.id);
    next();
  } catch (error) {
    next(error);
  }
}
