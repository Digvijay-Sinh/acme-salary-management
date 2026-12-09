import { Router } from 'express';
import { auditTrailController } from '../controllers/auditTrail.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  listAuditTrailValidation,
  timelineAuditTrailValidation,
} from '../validators/auditTrail.validator';
import { validate } from '../validators/validation.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listAuditTrailValidation), asyncHandler(auditTrailController.list));
router.get('/filters', asyncHandler(auditTrailController.filters));
router.get(
  '/timeline/:recordType/:entityId',
  validate(timelineAuditTrailValidation),
  asyncHandler(auditTrailController.timeline)
);

export default router;
