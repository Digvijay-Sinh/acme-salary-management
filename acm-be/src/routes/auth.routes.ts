import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authController } from '../controllers/auth.controller';
import { AppError } from '../errors';
import { requireAuth } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { loginValidation } from '../validators/auth.validator';
import { validate } from '../validators/validation.middleware';

const parsedLoginRateLimit = Number(process.env.LOGIN_RATE_LIMIT);

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number.isFinite(parsedLoginRateLimit) && parsedLoginRateLimit > 0 ? parsedLoginRateLimit : 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      new AppError({
        statusCode: 429,
        message: 'Too many login attempts. Please try again later.',
        errorCode: 'RATE_LIMIT_EXCEEDED',
      })
    );
  },
});

const router = Router();

router.post('/login', loginRateLimiter, validate(loginValidation), asyncHandler(authController.login));
router.post('/refresh', asyncHandler(authController.refresh));
router.post('/logout', asyncHandler(authController.logout));
router.get('/me', requireAuth, asyncHandler(authController.me));

export default router;
