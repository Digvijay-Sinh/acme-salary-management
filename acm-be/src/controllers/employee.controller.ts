import { Request, Response } from 'express';
import { employeeService } from '../services/employee.service';
import {
  CreateEmployeeInput,
  ListEmployeesQuery,
  UpdateEmployeeInput,
} from '../types/employee.types';
import { sendSuccess } from '../utils/apiResponse';

export const employeeController = {
  async list(req: Request, res: Response): Promise<Response> {
    const query = req.query as ListEmployeesQuery;
    const employees = await employeeService.listEmployees(query);
    return sendSuccess(res, { employees }, 'Employees retrieved');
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
};
