import { Request, Response } from 'express';
import { dashboardService } from '../services/dashboard.service';
import { DashboardQuery } from '../types/dashboard.types';
import { sendSuccess } from '../utils/apiResponse';

export const dashboardController = {
  async get(req: Request, res: Response): Promise<Response> {
    const query = req.query as unknown as DashboardQuery;
    const result = await dashboardService.getDashboard(query);
    return sendSuccess(res, result, 'Dashboard metrics retrieved');
  },
};
