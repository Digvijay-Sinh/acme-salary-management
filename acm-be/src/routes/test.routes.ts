import { Router } from 'express';
import { testController } from '../controllers/test.controller';
import {
  createTestSchema,
  deleteTestSchema,
  getTestByIdSchema,
  listTestsSchema,
  updateTestSchema,
} from '../validators/test.validator';
import { validate } from '../validators/validation.middleware';

const router = Router();

router.post('/', validate(createTestSchema), testController.create);
router.get('/', validate(listTestsSchema), testController.list);
router.get('/:id', validate(getTestByIdSchema), testController.getById);
router.patch('/:id', validate(updateTestSchema), testController.update);
router.delete('/:id', validate(deleteTestSchema), testController.remove);

export default router;
