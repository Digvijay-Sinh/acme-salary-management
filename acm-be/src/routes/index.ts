import { Router } from 'express';
import authRoutes from './auth.routes';
import orgLevelRoutes from './orgLevel.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/org-levels', orgLevelRoutes);

export default router;
