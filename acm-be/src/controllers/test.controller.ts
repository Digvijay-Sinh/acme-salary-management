import { Request, Response } from 'express';
import { TestCreationAttributes } from '../models';
import { ListTestsFilter } from '../repositories/test.repository';
import { TestService, testService as defaultTestService } from '../services/test.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export class TestController {
  constructor(private readonly testService: TestService = defaultTestService) {}

  public create = asyncHandler(async (req: Request, res: Response) => {
    const payload = req.body as TestCreationAttributes;
    const created = await this.testService.createTest(payload);
    return sendSuccess(res, created, 'Test record created successfully', 201);
  });

  public list = asyncHandler(async (req: Request, res: Response) => {
    const filter = req.query as unknown as ListTestsFilter;
    const result = await this.testService.listTests(filter);
    return sendSuccess(res, result, 'Test records fetched successfully');
  });

  public getById = asyncHandler(async (req: Request<{ id: string }>, res: Response) => {
    const record = await this.testService.getTestById(req.params.id);
    return sendSuccess(res, record, 'Test record fetched successfully');
  });

  public update = asyncHandler(async (req: Request<{ id: string }>, res: Response) => {
    const payload = req.body as Partial<TestCreationAttributes>;
    const updated = await this.testService.updateTest(req.params.id, payload);
    return sendSuccess(res, updated, 'Test record updated successfully');
  });

  public remove = asyncHandler(async (req: Request<{ id: string }>, res: Response) => {
    await this.testService.deleteTest(req.params.id);
    return sendSuccess(res, null, 'Test record deleted successfully');
  });
}

export const testController = new TestController();
