import { Request, Response } from 'express';
import { payBandService } from '../services/payBand.service';
import {
  CreatePayBandInput,
  ListPayBandsQuery,
  UpdatePayBandInput,
} from '../types/payBand.types';
import { sendSuccess } from '../utils/apiResponse';

export const payBandController = {
  async list(req: Request, res: Response): Promise<Response> {
    const query = req.query as ListPayBandsQuery;
    const payBands = await payBandService.listPayBands(query);
    return sendSuccess(res, { payBands }, 'Pay bands retrieved');
  },

  async getById(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    const payBand = await payBandService.getPayBandById(id);
    return sendSuccess(res, { payBand }, 'Pay band retrieved');
  },

  async create(req: Request, res: Response): Promise<Response> {
    const input = req.body as CreatePayBandInput;
    const payBand = await payBandService.createPayBand(input);
    return sendSuccess(res, { payBand }, 'Pay band created successfully', 201);
  },

  async update(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    const input = req.body as UpdatePayBandInput;
    const payBand = await payBandService.updatePayBand(id, input);
    return sendSuccess(res, { payBand }, 'Pay band updated successfully');
  },

  async remove(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    await payBandService.deletePayBand(id);
    return sendSuccess(res, null, 'Pay band deleted successfully');
  },
};
