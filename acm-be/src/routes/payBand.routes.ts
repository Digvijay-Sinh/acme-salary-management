import { Router } from 'express';
import { payBandController } from '../controllers/payBand.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createPayBandValidation,
  listPayBandsValidation,
  payBandIdValidation,
  updatePayBandValidation,
} from '../validators/payBand.validator';
import { validate } from '../validators/validation.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listPayBandsValidation), asyncHandler(payBandController.list));
router.get('/:id', validate(payBandIdValidation), asyncHandler(payBandController.getById));
router.post('/', validate(createPayBandValidation), asyncHandler(payBandController.create));
router.patch('/:id', validate(updatePayBandValidation), asyncHandler(payBandController.update));
router.delete('/:id', validate(payBandIdValidation), asyncHandler(payBandController.remove));

export default router;
