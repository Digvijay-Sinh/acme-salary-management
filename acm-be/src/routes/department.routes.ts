import { Router } from 'express';
import { departmentController } from '../controllers/department.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { listDepartmentsValidation } from '../validators/department.validator';
import { validate } from '../validators/validation.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listDepartmentsValidation), asyncHandler(departmentController.list));

export default router;
