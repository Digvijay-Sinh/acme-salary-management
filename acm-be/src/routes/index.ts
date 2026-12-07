import { Router } from 'express';
import authRoutes from './auth.routes';
import currencyRoutes from './currency.routes';
import departmentRoutes from './department.routes';
import jobGroupRoutes from './jobGroup.routes';
import locationRoutes from './location.routes';
import orgLevelRoutes from './orgLevel.routes';
import payBandRoutes from './payBand.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/currencies', currencyRoutes);
router.use('/departments', departmentRoutes);
router.use('/org-levels', orgLevelRoutes);
router.use('/job-groups', jobGroupRoutes);
router.use('/locations', locationRoutes);
router.use('/pay-bands', payBandRoutes);

export default router;
