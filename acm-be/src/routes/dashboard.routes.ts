import { Router } from 'express';
import { dashboardController } from '../controllers/dashboard.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { getDashboardValidation } from '../validators/dashboard.validator';
import { validate } from '../validators/validation.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', validate(getDashboardValidation), asyncHandler(dashboardController.get));

export default router;
