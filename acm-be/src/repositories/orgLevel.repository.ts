import { Op, Transaction } from 'sequelize';
import { Employee } from '../models/Employee';
import { OrgLevel } from '../models/OrgLevel';
import { OrgLevelPayBand } from '../models/OrgLevelPayBand';
import { CreateOrgLevelInput, UpdateOrgLevelInput } from '../types/orgLevel.types';

const ORG_LEVEL_ATTRIBUTES = [
  'id',
  'code',
  'name',
  'rankOrder',
  'createdAt',
  'updatedAt',
] as const;

export const orgLevelRepository = {
  async findAll(search?: string, limit = 100, offset = 0): Promise<OrgLevel[]> {
    const trimmedSearch = search?.trim();
    const where = trimmedSearch
      ? {
          [Op.or]: [
            { code: { [Op.iLike]: `%${trimmedSearch}%` } },
            { name: { [Op.iLike]: `%${trimmedSearch}%` } },
          ],
        }
      : undefined;

    return OrgLevel.findAll({
      attributes: [...ORG_LEVEL_ATTRIBUTES],
      where,
      order: [
        ['rankOrder', 'ASC'],
        ['code', 'ASC'],
      ],
      limit,
      offset,
    });
  },

  async findById(id: string, transaction?: Transaction): Promise<OrgLevel | null> {
    return OrgLevel.findByPk(id, { transaction });
  },

  async findByCode(
    code: string,
    excludeId?: string,
    transaction?: Transaction
  ): Promise<OrgLevel | null> {
    return OrgLevel.findOne({
      where: excludeId ? { code, id: { [Op.ne]: excludeId } } : { code },
      transaction,
    });
  },

  async create(data: CreateOrgLevelInput, transaction: Transaction): Promise<OrgLevel> {
    return OrgLevel.create(data, { transaction });
  },

  async update(
    orgLevel: OrgLevel,
    data: UpdateOrgLevelInput,
    transaction: Transaction
  ): Promise<OrgLevel> {
    return orgLevel.update(data, { transaction });
  },

  async delete(orgLevel: OrgLevel, transaction: Transaction): Promise<void> {
    await orgLevel.destroy({ transaction });
  },

  async countPayBandReferences(orgLevelId: string, transaction?: Transaction): Promise<number> {
    return OrgLevelPayBand.count({
      where: { orgLevelId },
      transaction,
    });
  },

  async countEmployeeReferences(orgLevelId: string, transaction?: Transaction): Promise<number> {
    return Employee.count({
      where: { orgLevelId },
      transaction,
    });
  },
};
