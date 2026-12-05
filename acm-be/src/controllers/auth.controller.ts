import { CookieOptions, Request, Response } from 'express';
import { env } from '../config/env';
import { UnauthorizedError } from '../errors';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from '../middlewares/auth.middleware';
import { authService } from '../services/auth.service';
import { LoginInput } from '../types/auth.types';
import { sendSuccess } from '../utils/apiResponse';

const DURATION_MULTIPLIERS_MS: Record<string, number> = {
  ms: 1,
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
  w: 7 * 24 * 60 * 60 * 1000,
};

/** Parses a JWT duration string (e.g. "15m", "7d") into milliseconds for cookie maxAge. */
function parseDurationToMs(duration: string, fallbackMs: number): number {
  const match = duration.trim().match(/^(\d+(?:\.\d+)?)\s*(ms|s|m|h|d|w)?$/i);
  if (!match) {
    return fallbackMs;
  }

  const value = Number(match[1]);
  const unit = (match[2] ?? 's').toLowerCase();
  const multiplier = DURATION_MULTIPLIERS_MS[unit];
  return multiplier ? Math.round(value * multiplier) : fallbackMs;
}

const DEFAULT_ACCESS_MAX_AGE_MS = 15 * 60 * 1000;
const DEFAULT_REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function getBaseCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production' || env.COOKIE_SECURE,
    path: '/',
  };
}

function clearAuthCookies(res: Response): void {
  const baseOptions = getBaseCookieOptions();
  res.clearCookie(ACCESS_TOKEN_COOKIE, baseOptions);
  res.clearCookie(REFRESH_TOKEN_COOKIE, baseOptions);
}

export const authController = {
  async login(req: Request, res: Response): Promise<Response> {
    const { email, password } = req.body as LoginInput;
    const { user, accessToken, refreshToken } = await authService.login({ email, password });
    const baseOptions = getBaseCookieOptions();

    res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
      ...baseOptions,
      maxAge: parseDurationToMs(env.JWT_ACCESS_EXPIRES_IN, DEFAULT_ACCESS_MAX_AGE_MS),
    });
    res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
      ...baseOptions,
      maxAge: parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN, DEFAULT_REFRESH_MAX_AGE_MS),
    });

    return sendSuccess(res, { user }, 'Signed in successfully');
  },

  async refresh(req: Request, res: Response): Promise<Response> {
    const refreshToken = (req.cookies?.[REFRESH_TOKEN_COOKIE] as string | undefined) ?? '';

    try {
      const { user, accessToken } = await authService.refreshAccessToken(refreshToken);
      res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
        ...getBaseCookieOptions(),
        maxAge: parseDurationToMs(env.JWT_ACCESS_EXPIRES_IN, DEFAULT_ACCESS_MAX_AGE_MS),
      });

      return sendSuccess(res, { user }, 'Session refreshed');
    } catch (error) {
      clearAuthCookies(res);
      throw error;
    }
  },

  async logout(_req: Request, res: Response): Promise<Response> {
    clearAuthCookies(res);
    return sendSuccess(res, null, 'Signed out successfully');
  },

  async me(req: Request, res: Response): Promise<Response> {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required', 'AUTH_REQUIRED');
    }

    const user = await authService.getCurrentUser(req.user.id);
    return sendSuccess(res, { user }, 'Authenticated user retrieved');
  },
};
