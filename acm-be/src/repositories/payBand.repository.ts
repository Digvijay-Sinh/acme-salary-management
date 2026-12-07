import { Op, Transaction, WhereOptions } from 'sequelize';
import { Employee } from '../models/Employee';
import { JobGroup } from '../models/JobGroup';
import { OrgLevel } from '../models/OrgLevel';
import { OrgLevelPayBand } from '../models/OrgLevelPayBand';
import { ListPayBandsQuery } from '../types/payBand.types';

const PAY_BAND_ATTRIBUTES = [
  'id',
  'orgLevelId',
  'jobGroupId',
  'minBasePayUsd',
  'midBasePayUsd',
  'maxBasePayUsd',
  'createdAt',
  'updatedAt',
] as const;

const ORG_LEVEL_INCLUDE = {
  model: OrgLevel,
  as: 'orgLevel',
  attributes: ['id', 'code', 'name', 'rankOrder'],
};

const JOB_GROUP_INCLUDE = {
  model: JobGroup,
  as: 'jobGroup',
  attributes: ['id', 'code', 'name'],
};

export interface CreatePayBandRecord {
  orgLevelId: string;
  jobGroupId: string;
  minBasePayUsd: string;
  midBasePayUsd: string;
  maxBasePayUsd: string;
}

export interface UpdatePayBandRecord {
  minBasePayUsd?: string;
  midBasePayUsd?: string;
  maxBasePayUsd?: string;
}

export const payBandRepository = {
  async findAll(query: ListPayBandsQuery = {}): Promise<OrgLevelPayBand[]> {
    const { search, orgLevelId, jobGroupId, limit = 100, offset = 0 } = query;
    const trimmedSearch = search?.trim();

    const conditions: WhereOptions[] = [];
    if (orgLevelId) {
      conditions.push({ orgLevelId });
    }
    if (jobGroupId) {
      conditions.push({ jobGroupId });
    }
    if (trimmedSearch) {
      conditions.push({
        [Op.or]: [
          { '$orgLevel.code$': { [Op.iLike]: `%${trimmedSearch}%` } },
          { '$orgLevel.name$': { [Op.iLike]: `%${trimmedSearch}%` } },
          { '$jobGroup.code$': { [Op.iLike]: `%${trimmedSearch}%` } },
          { '$jobGroup.name$': { [Op.iLike]: `%${trimmedSearch}%` } },
        ],
      });
    }

    const where = conditions.length > 0 ? { [Op.and]: conditions } : undefined;

    return OrgLevelPayBand.findAll({
      attributes: [...PAY_BAND_ATTRIBUTES],
      include: [ORG_LEVEL_INCLUDE, JOB_GROUP_INCLUDE],
      where,
      order: [
        [{ model: OrgLevel, as: 'orgLevel' }, 'rankOrder', 'ASC'],
        [{ model: OrgLevel, as: 'orgLevel' }, 'code', 'ASC'],
        [{ model: JobGroup, as: 'jobGroup' }, 'code', 'ASC'],
      ],
      limit,
      offset,
    });
  },

  async findById(id: string, transaction?: Transaction): Promise<OrgLevelPayBand | null> {
    return OrgLevelPayBand.findByPk(id, {
      attributes: [...PAY_BAND_ATTRIBUTES],
      include: [ORG_LEVEL_INCLUDE, JOB_GROUP_INCLUDE],
      transaction,
    });
  },

  async findByPair(
    orgLevelId: string,
    jobGroupId: string,
    transaction?: Transaction
  ): Promise<OrgLevelPayBand | null> {
    return OrgLevelPayBand.findOne({
      attributes: [...PAY_BAND_ATTRIBUTES],
      where: { orgLevelId, jobGroupId },
      transaction,
    });
  },

  async create(data: CreatePayBandRecord, transaction: Transaction): Promise<OrgLevelPayBand> {
    const created = await OrgLevelPayBand.create(data, { transaction });
    const withAssociations = await payBandRepository.findById(created.id, transaction);
    return withAssociations ?? created;
  },

  async update(
    payBand: OrgLevelPayBand,
    data: UpdatePayBandRecord,
    transaction: Transaction
  ): Promise<OrgLevelPayBand> {
    await payBand.update(data, { transaction });
    const withAssociations = await payBandRepository.findById(payBand.id, transaction);
    return withAssociations ?? payBand;
  },

  async delete(payBand: OrgLevelPayBand, transaction: Transaction): Promise<void> {
    await payBand.destroy({ transaction });
  },

  async countActiveEmployeesByPair(
    orgLevelId: string,
    jobGroupId: string,
    transaction?: Transaction
  ): Promise<number> {
    return Employee.count({
      where: {
        orgLevelId,
        jobGroupId,
        status: 'ACTIVE',
      },
      transaction,
    });
  },
};
