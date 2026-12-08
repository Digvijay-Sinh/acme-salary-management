import { Op, Transaction } from 'sequelize';
import { Department } from '../models/Department';

const DEPARTMENT_ATTRIBUTES = [
  'id',
  'code',
  'name',
  'createdAt',
  'updatedAt',
] as const;

export const departmentRepository = {
  async findAll(search?: string, limit = 100, offset = 0): Promise<Department[]> {
    const trimmedSearch = search?.trim();
    const where = trimmedSearch
      ? {
          [Op.or]: [
            { code: { [Op.iLike]: `%${trimmedSearch}%` } },
            { name: { [Op.iLike]: `%${trimmedSearch}%` } },
          ],
        }
      : undefined;

    return Department.findAll({
      attributes: [...DEPARTMENT_ATTRIBUTES],
      where,
      order: [['name', 'ASC']],
      limit,
      offset,
    });
  },

  async findById(id: string, transaction?: Transaction): Promise<Department | null> {
    return Department.findByPk(id, {
      attributes: [...DEPARTMENT_ATTRIBUTES],
      transaction,
    });
  },
};
