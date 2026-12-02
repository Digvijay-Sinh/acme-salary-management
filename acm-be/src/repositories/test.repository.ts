import { Op, WhereOptions } from 'sequelize';
import { Test, TestAttributes, TestCreationAttributes } from '../models';

export interface ListTestsFilter {
  page: number;
  limit: number;
  sortBy: 'createdAt' | 'updatedAt' | 'name' | 'email';
  sortOrder: 'ASC' | 'DESC';
  isActive?: boolean;
  search?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export class TestRepository {
  public async create(payload: TestCreationAttributes): Promise<Test> {
    return Test.create(payload);
  }

  public async findById(id: string): Promise<Test | null> {
    return Test.findByPk(id);
  }

  public async findByEmail(email: string): Promise<Test | null> {
    return Test.findOne({ where: { email } });
  }

  public async findAllPaginated(filter: ListTestsFilter): Promise<PaginatedResult<Test>> {
    const where: WhereOptions<TestAttributes> = {};

    if (filter.isActive !== undefined) {
      where.isActive = filter.isActive;
    }

    if (filter.search) {
      const pattern = `%${filter.search}%`;
      Object.assign(where, {
        [Op.or]: [
          { name: { [Op.iLike]: pattern } },
          { email: { [Op.iLike]: pattern } },
        ],
      });
    }

    const offset = (filter.page - 1) * filter.limit;

    const { rows, count } = await Test.findAndCountAll({
      where,
      limit: filter.limit,
      offset,
      order: [[filter.sortBy, filter.sortOrder]],
    });

    return {
      items: rows,
      total: count,
      page: filter.page,
      limit: filter.limit,
      totalPages: Math.ceil(count / filter.limit),
    };
  }

  public async updateById(
    id: string,
    payload: Partial<TestCreationAttributes>
  ): Promise<Test | null> {
    const record = await Test.findByPk(id);
    if (!record) {
      return null;
    }

    return record.update(payload);
  }

  public async deleteById(id: string): Promise<boolean> {
    const deletedCount = await Test.destroy({ where: { id } });
    return deletedCount > 0;
  }
}

export const testRepository = new TestRepository();
