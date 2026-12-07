import { Request, Response } from 'express';
import { jobGroupService } from '../services/jobGroup.service';
import {
  CreateJobGroupInput,
  ListJobGroupsQuery,
  UpdateJobGroupInput,
} from '../types/jobGroup.types';
import { sendSuccess } from '../utils/apiResponse';

export const jobGroupController = {
  async list(req: Request, res: Response): Promise<Response> {
    const { search, limit, offset } = req.query as ListJobGroupsQuery;
    const jobGroups = await jobGroupService.listJobGroups(search, limit, offset);
    return sendSuccess(res, { jobGroups }, 'Job groups retrieved');
  },

  async getById(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    const jobGroup = await jobGroupService.getJobGroupById(id);
    return sendSuccess(res, { jobGroup }, 'Job group retrieved');
  },

  async create(req: Request, res: Response): Promise<Response> {
    const input = req.body as CreateJobGroupInput;
    const jobGroup = await jobGroupService.createJobGroup(input);
    return sendSuccess(res, { jobGroup }, 'Job group created successfully', 201);
  },

  async update(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    const input = req.body as UpdateJobGroupInput;
    const jobGroup = await jobGroupService.updateJobGroup(id, input);
    return sendSuccess(res, { jobGroup }, 'Job group updated successfully');
  },

  async remove(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    await jobGroupService.deleteJobGroup(id);
    return sendSuccess(res, null, 'Job group deleted successfully');
  },
};
