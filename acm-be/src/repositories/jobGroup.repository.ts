import { Op, Transaction } from 'sequelize';
import { Employee } from '../models/Employee';
import { JobGroup } from '../models/JobGroup';
import { OrgLevelPayBand } from '../models/OrgLevelPayBand';
import { CreateJobGroupInput, UpdateJobGroupInput } from '../types/jobGroup.types';

const JOB_GROUP_ATTRIBUTES = [
  'id',
  'code',
  'name',
  'description',
  'createdAt',
  'updatedAt',
] as const;

export const jobGroupRepository = {
  async findAll(search?: string, limit = 100, offset = 0): Promise<JobGroup[]> {
    const trimmedSearch = search?.trim();
    const where = trimmedSearch
      ? {
          [Op.or]: [
            { code: { [Op.iLike]: `%${trimmedSearch}%` } },
            { name: { [Op.iLike]: `%${trimmedSearch}%` } },
          ],
        }
      : undefined;

    return JobGroup.findAll({
      attributes: [...JOB_GROUP_ATTRIBUTES],
      where,
      order: [['code', 'ASC']],
      limit,
      offset,
    });
  },

  async findById(id: string, transaction?: Transaction): Promise<JobGroup | null> {
    return JobGroup.findByPk(id, {
      attributes: [...JOB_GROUP_ATTRIBUTES],
      transaction,
    });
  },

  async findByCode(
    code: string,
    excludeId?: string,
    transaction?: Transaction
  ): Promise<JobGroup | null> {
    return JobGroup.findOne({
      attributes: [...JOB_GROUP_ATTRIBUTES],
      where: excludeId ? { code, id: { [Op.ne]: excludeId } } : { code },
      transaction,
    });
  },

  async findByName(
    name: string,
    excludeId?: string,
    transaction?: Transaction
  ): Promise<JobGroup | null> {
    return JobGroup.findOne({
      attributes: [...JOB_GROUP_ATTRIBUTES],
      where: excludeId
        ? { name: { [Op.iLike]: name }, id: { [Op.ne]: excludeId } }
        : { name: { [Op.iLike]: name } },
      transaction,
    });
  },

  async create(data: CreateJobGroupInput, transaction: Transaction): Promise<JobGroup> {
    return JobGroup.create(data, { transaction });
  },

  async update(
    jobGroup: JobGroup,
    data: UpdateJobGroupInput,
    transaction: Transaction
  ): Promise<JobGroup> {
    return jobGroup.update(data, { transaction });
  },

  async delete(jobGroup: JobGroup, transaction: Transaction): Promise<void> {
    await jobGroup.destroy({ transaction });
  },

  async countPayBandReferences(jobGroupId: string, transaction?: Transaction): Promise<number> {
    return OrgLevelPayBand.count({
      where: { jobGroupId },
      transaction,
    });
  },

  async countEmployeeReferences(jobGroupId: string, transaction?: Transaction): Promise<number> {
    return Employee.count({
      where: { jobGroupId },
      transaction,
    });
  },
};
