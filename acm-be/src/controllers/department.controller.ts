import { Request, Response } from 'express';
import { departmentService } from '../services/department.service';
import { ListDepartmentsQuery } from '../types/department.types';
import { sendSuccess } from '../utils/apiResponse';

export const departmentController = {
  async list(req: Request, res: Response): Promise<Response> {
    const { search, limit, offset } = req.query as ListDepartmentsQuery;
    const departments = await departmentService.listDepartments(search, limit, offset);
    return sendSuccess(res, { departments }, 'Departments retrieved');
  },
};
