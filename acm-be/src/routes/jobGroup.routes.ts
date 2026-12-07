import { Router } from 'express';
import { jobGroupController } from '../controllers/jobGroup.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createJobGroupValidation,
  jobGroupIdValidation,
  listJobGroupsValidation,
  updateJobGroupValidation,
} from '../validators/jobGroup.validator';
import { validate } from '../validators/validation.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listJobGroupsValidation), asyncHandler(jobGroupController.list));
router.get('/:id', validate(jobGroupIdValidation), asyncHandler(jobGroupController.getById));
router.post('/', validate(createJobGroupValidation), asyncHandler(jobGroupController.create));
router.patch('/:id', validate(updateJobGroupValidation), asyncHandler(jobGroupController.update));
router.delete('/:id', validate(jobGroupIdValidation), asyncHandler(jobGroupController.remove));

export default router;
