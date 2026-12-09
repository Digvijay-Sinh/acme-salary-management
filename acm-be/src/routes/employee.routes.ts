import { Router } from 'express';
import { employeeController } from '../controllers/employee.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { uploadXlsxFile } from '../middlewares/upload.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createEmployeeValidation,
  employeeIdValidation,
  exportEmployeesValidation,
  listEmployeesValidation,
  updateEmployeeValidation,
} from '../validators/employee.validator';
import { validate } from '../validators/validation.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listEmployeesValidation), asyncHandler(employeeController.list));
router.get('/import/template', asyncHandler(employeeController.downloadImportTemplate));
router.post('/import', uploadXlsxFile, asyncHandler(employeeController.bulkImport));
router.get('/export', validate(exportEmployeesValidation), asyncHandler(employeeController.exportExcel));
router.get('/:id', validate(employeeIdValidation), asyncHandler(employeeController.getById));
router.post('/', validate(createEmployeeValidation), asyncHandler(employeeController.create));
router.patch('/:id', validate(updateEmployeeValidation), asyncHandler(employeeController.update));
router.put('/:id', validate(updateEmployeeValidation), asyncHandler(employeeController.update));
router.delete('/:id', validate(employeeIdValidation), asyncHandler(employeeController.remove));

export default router;
