import { Request, Response } from 'express';
import { BadRequestError } from '../errors';
import { employeeService } from '../services/employee.service';
import { employeeExcelService } from '../services/employeeExcel.service';
import {
  CreateEmployeeInput,
  ExportEmployeesQuery,
  ListEmployeesQuery,
  UpdateEmployeeInput,
} from '../types/employee.types';
import { sendSuccess } from '../utils/apiResponse';

const XLSX_CONTENT_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export const employeeController = {
  async list(req: Request, res: Response): Promise<Response> {
    const query = req.query as ListEmployeesQuery;
    const result = await employeeService.listEmployees(query);
    return sendSuccess(res, result, 'Employees retrieved');
  },

  async getById(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    const employee = await employeeService.getEmployeeById(id);
    return sendSuccess(res, { employee }, 'Employee retrieved');
  },

  async create(req: Request, res: Response): Promise<Response> {
    const input = req.body as CreateEmployeeInput;
    const employee = await employeeService.createEmployee(input);
    return sendSuccess(res, { employee }, 'Employee created successfully', 201);
  },

  async update(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    const input = req.body as UpdateEmployeeInput;
    const employee = await employeeService.updateEmployee(id, input);
    return sendSuccess(res, { employee }, 'Employee updated successfully');
  },

  async remove(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    const employee = await employeeService.markEmployeeAsLeft(id);
    return sendSuccess(res, { employee }, 'Employee marked as left');
  },

  async downloadImportTemplate(_req: Request, res: Response): Promise<Response> {
    const buffer = await employeeExcelService.generateImportTemplate();
    res.setHeader('Content-Type', XLSX_CONTENT_TYPE);
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="acme-employees-import-template.xlsx"'
    );
    return res.status(200).send(buffer);
  },

  async bulkImport(req: Request, res: Response): Promise<Response> {
    if (!req.file) {
      throw new BadRequestError('No .xlsx file uploaded', 'IMPORT_FILE_REQUIRED');
    }
    const result = await employeeExcelService.importEmployeesFromWorkbook(req.file.buffer);
    return sendSuccess(
      res,
      result,
      `${result.importedCount} ${result.importedCount === 1 ? 'employee' : 'employees'} imported successfully`,
      201
    );
  },

  async exportExcel(req: Request, res: Response): Promise<Response> {
    const query = req.query as ExportEmployeesQuery;
    const { buffer, filename } = await employeeExcelService.exportEmployeesWorkbook(query);
    res.setHeader('Content-Type', XLSX_CONTENT_TYPE);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(buffer);
  },
};
