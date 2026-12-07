import { Request, Response } from 'express';
import { locationService } from '../services/location.service';
import {
  CreateLocationInput,
  ListLocationsQuery,
  UpdateLocationInput,
} from '../types/location.types';
import { sendSuccess } from '../utils/apiResponse';

export const locationController = {
  async list(req: Request, res: Response): Promise<Response> {
    const { search, limit, offset } = req.query as ListLocationsQuery;
    const locations = await locationService.listLocations(search, limit, offset);
    return sendSuccess(res, { locations }, 'Locations retrieved');
  },

  async getById(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    const location = await locationService.getLocationById(id);
    return sendSuccess(res, { location }, 'Location retrieved');
  },

  async create(req: Request, res: Response): Promise<Response> {
    const input = req.body as CreateLocationInput;
    const location = await locationService.createLocation(input);
    return sendSuccess(res, { location }, 'Location created successfully', 201);
  },

  async update(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    const input = req.body as UpdateLocationInput;
    const location = await locationService.updateLocation(id, input);
    return sendSuccess(res, { location }, 'Location updated successfully');
  },

  async remove(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    await locationService.deleteLocation(id);
    return sendSuccess(res, null, 'Location deleted successfully');
  },
};
