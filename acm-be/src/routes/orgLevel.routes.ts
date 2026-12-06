import { Router } from 'express';
import { orgLevelController } from '../controllers/orgLevel.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createOrgLevelValidation,
  listOrgLevelsValidation,
  orgLevelIdValidation,
  updateOrgLevelValidation,
} from '../validators/orgLevel.validator';
import { validate } from '../validators/validation.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listOrgLevelsValidation), asyncHandler(orgLevelController.list));
router.get('/:id', validate(orgLevelIdValidation), asyncHandler(orgLevelController.getById));
router.post('/', validate(createOrgLevelValidation), asyncHandler(orgLevelController.create));
router.patch('/:id', validate(updateOrgLevelValidation), asyncHandler(orgLevelController.update));
router.delete('/:id', validate(orgLevelIdValidation), asyncHandler(orgLevelController.remove));

export default router;
