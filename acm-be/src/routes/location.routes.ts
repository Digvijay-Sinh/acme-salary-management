import { Router } from 'express';
import { locationController } from '../controllers/location.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createLocationValidation,
  listLocationsValidation,
  locationIdValidation,
  updateLocationValidation,
} from '../validators/location.validator';
import { validate } from '../validators/validation.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listLocationsValidation), asyncHandler(locationController.list));
router.get('/:id', validate(locationIdValidation), asyncHandler(locationController.getById));
router.post('/', validate(createLocationValidation), asyncHandler(locationController.create));
router.patch('/:id', validate(updateLocationValidation), asyncHandler(locationController.update));
router.delete('/:id', validate(locationIdValidation), asyncHandler(locationController.remove));

export default router;
