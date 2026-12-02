import { ConflictError, NotFoundError } from '../errors';
import { TestAttributes, TestCreationAttributes } from '../models';
import {
  ListTestsFilter,
  PaginatedResult,
  TestRepository,
  testRepository as defaultTestRepository,
} from '../repositories/test.repository';

export class TestService {
  constructor(private readonly testRepository: TestRepository = defaultTestRepository) {}

  public async createTest(payload: TestCreationAttributes): Promise<TestAttributes> {
    const existing = await this.testRepository.findByEmail(payload.email);
    if (existing) {
      throw new ConflictError(
        `A test record with email "${payload.email}" already exists`,
        'TEST_EMAIL_EXISTS'
      );
    }

    const created = await this.testRepository.create(payload);
    return created.toJSON();
  }

  public async getTestById(id: string): Promise<TestAttributes> {
    const record = await this.testRepository.findById(id);
    if (!record) {
      throw new NotFoundError(`Test record with id "${id}" not found`, 'TEST_NOT_FOUND');
    }

    return record.toJSON();
  }

  public async listTests(filter: ListTestsFilter): Promise<PaginatedResult<TestAttributes>> {
    const result = await this.testRepository.findAllPaginated(filter);
    return {
      ...result,
      items: result.items.map((item) => item.toJSON()),
    };
  }

  public async updateTest(
    id: string,
    payload: Partial<TestCreationAttributes>
  ): Promise<TestAttributes> {
    const existing = await this.testRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Test record with id "${id}" not found`, 'TEST_NOT_FOUND');
    }

    if (payload.email && payload.email !== existing.email) {
      const emailOwner = await this.testRepository.findByEmail(payload.email);
      if (emailOwner) {
        throw new ConflictError(
          `A test record with email "${payload.email}" already exists`,
          'TEST_EMAIL_EXISTS'
        );
      }
    }

    const updated = await this.testRepository.updateById(id, payload);
    if (!updated) {
      throw new NotFoundError(`Test record with id "${id}" not found`, 'TEST_NOT_FOUND');
    }

    return updated.toJSON();
  }

  public async deleteTest(id: string): Promise<void> {
    const deleted = await this.testRepository.deleteById(id);
    if (!deleted) {
      throw new NotFoundError(`Test record with id "${id}" not found`, 'TEST_NOT_FOUND');
    }
  }
}

export const testService = new TestService();
