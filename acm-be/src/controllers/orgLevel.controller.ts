import { Request, Response } from 'express';
import { orgLevelService } from '../services/orgLevel.service';
import {
  CreateOrgLevelInput,
  ListOrgLevelsQuery,
  UpdateOrgLevelInput,
} from '../types/orgLevel.types';
import { sendSuccess } from '../utils/apiResponse';

export const orgLevelController = {
  async list(req: Request, res: Response): Promise<Response> {
    const { search, limit, offset } = req.query as ListOrgLevelsQuery;
    const orgLevels = await orgLevelService.listOrgLevels(search, limit, offset);
    return sendSuccess(res, { orgLevels }, 'Org levels retrieved');
  },

  async getById(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    const orgLevel = await orgLevelService.getOrgLevelById(id);
    return sendSuccess(res, { orgLevel }, 'Org level retrieved');
  },

  async create(req: Request, res: Response): Promise<Response> {
    const input = req.body as CreateOrgLevelInput;
    const orgLevel = await orgLevelService.createOrgLevel(input);
    return sendSuccess(res, { orgLevel }, 'Org level created successfully', 201);
  },

  async update(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    const input = req.body as UpdateOrgLevelInput;
    const orgLevel = await orgLevelService.updateOrgLevel(id, input);
    return sendSuccess(res, { orgLevel }, 'Org level updated successfully');
  },

  async remove(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    await orgLevelService.deleteOrgLevel(id);
    return sendSuccess(res, null, 'Org level deleted successfully');
  },
};
