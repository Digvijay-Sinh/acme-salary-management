import { Router } from 'express';
import { currencyController } from '../controllers/currency.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  listCurrenciesValidation,
  updateCurrencyRateValidation,
} from '../validators/currency.validator';
import { validate } from '../validators/validation.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listCurrenciesValidation), asyncHandler(currencyController.list));
router.patch(
  '/:code',
  validate(updateCurrencyRateValidation),
  asyncHandler(currencyController.updateRate)
);

export default router;
