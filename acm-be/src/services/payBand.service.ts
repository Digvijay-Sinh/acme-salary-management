import { Transaction } from 'sequelize';
import { sequelize } from '../config/database';
import { BadRequestError, ConflictError, NotFoundError } from '../errors';
import { OrgLevelPayBand } from '../models/OrgLevelPayBand';
import { jobGroupRepository } from '../repositories/jobGroup.repository';
import { orgLevelRepository } from '../repositories/orgLevel.repository';
import { payBandRepository } from '../repositories/payBand.repository';
import {
  CreatePayBandInput,
  ListPayBandsQuery,
  PayBandDto,
  UpdatePayBandInput,
} from '../types/payBand.types';
import { toIsoString } from '../utils/date';

function toPayBandDto(payBand: OrgLevelPayBand): PayBandDto {
  const orgLevel = payBand.orgLevel;
  const jobGroup = payBand.jobGroup;

  return {
    id: payBand.id,
    orgLevelId: payBand.orgLevelId,
    jobGroupId: payBand.jobGroupId,
    minBasePayUsd: Number(payBand.minBasePayUsd),
    midBasePayUsd: Number(payBand.midBasePayUsd),
    maxBasePayUsd: Number(payBand.maxBasePayUsd),
    orgLevel: orgLevel
      ? {
          id: orgLevel.id,
          code: orgLevel.code,
          name: orgLevel.name,
          rankOrder: orgLevel.rankOrder,
        }
      : {
          id: payBand.orgLevelId,
          code: '',
          name: '',
          rankOrder: 0,
        },
    jobGroup: jobGroup
      ? {
          id: jobGroup.id,
          code: jobGroup.code,
          name: jobGroup.name,
        }
      : {
          id: payBand.jobGroupId,
          code: '',
          name: '',
        },
    createdAt: toIsoString(payBand.createdAt),
    updatedAt: toIsoString(payBand.updatedAt),
  };
}

function assertValidRange(min: number, mid: number, max: number): void {
  if (min < 0 || mid < 0 || max < 0 || min > mid || mid > max) {
    throw new BadRequestError(
      'Pay band range must satisfy 0 <= minimum <= midpoint <= maximum',
      'INVALID_PAY_BAND_RANGE'
    );
  }
}

async function assertReferencesExist(
  orgLevelId: string,
  jobGroupId: string,
  transaction: Transaction
): Promise<void> {
  const [orgLevel, jobGroup] = await Promise.all([
    orgLevelRepository.findById(orgLevelId, transaction),
    jobGroupRepository.findById(jobGroupId, transaction),
  ]);

  if (!orgLevel) {
    throw new NotFoundError('Org level not found', 'ORG_LEVEL_NOT_FOUND');
  }
  if (!jobGroup) {
    throw new NotFoundError('Job group not found', 'JOB_GROUP_NOT_FOUND');
  }
}

export const payBandService = {
  async listPayBands(query: ListPayBandsQuery = {}): Promise<PayBandDto[]> {
    const records = await payBandRepository.findAll(query);
    return records.map(toPayBandDto);
  },

  async getPayBandById(id: string): Promise<PayBandDto> {
    const record = await payBandRepository.findById(id);
    if (!record) {
      throw new NotFoundError('Pay band not found', 'PAY_BAND_NOT_FOUND');
    }
    return toPayBandDto(record);
  },

  async createPayBand(input: CreatePayBandInput): Promise<PayBandDto> {
    assertValidRange(input.minBasePayUsd, input.midBasePayUsd, input.maxBasePayUsd);

    const created = await sequelize.transaction(async (transaction) => {
      await assertReferencesExist(input.orgLevelId, input.jobGroupId, transaction);

      const existing = await payBandRepository.findByPair(
        input.orgLevelId,
        input.jobGroupId,
        transaction
      );
      if (existing) {
        throw new ConflictError(
          'A pay band for this org level and job group already exists',
          'PAY_BAND_CONFLICT'
        );
      }

      return payBandRepository.create(
        {
          orgLevelId: input.orgLevelId,
          jobGroupId: input.jobGroupId,
          minBasePayUsd: input.minBasePayUsd.toFixed(2),
          midBasePayUsd: input.midBasePayUsd.toFixed(2),
          maxBasePayUsd: input.maxBasePayUsd.toFixed(2),
        },
        transaction
      );
    });

    return toPayBandDto(created);
  },

  async updatePayBand(id: string, input: UpdatePayBandInput): Promise<PayBandDto> {
    const updated = await sequelize.transaction(async (transaction) => {
      const existing = await payBandRepository.findById(id, transaction);
      if (!existing) {
        throw new NotFoundError('Pay band not found', 'PAY_BAND_NOT_FOUND');
      }

      const nextMin = input.minBasePayUsd ?? Number(existing.minBasePayUsd);
      const nextMid = input.midBasePayUsd ?? Number(existing.midBasePayUsd);
      const nextMax = input.maxBasePayUsd ?? Number(existing.maxBasePayUsd);

      assertValidRange(nextMin, nextMid, nextMax);

      return payBandRepository.update(
        existing,
        {
          minBasePayUsd: nextMin.toFixed(2),
          midBasePayUsd: nextMid.toFixed(2),
          maxBasePayUsd: nextMax.toFixed(2),
        },
        transaction
      );
    });

    return toPayBandDto(updated);
  },

  async deletePayBand(id: string): Promise<void> {
    await sequelize.transaction(async (transaction) => {
      const existing = await payBandRepository.findById(id, transaction);
      if (!existing) {
        throw new NotFoundError('Pay band not found', 'PAY_BAND_NOT_FOUND');
      }

      const activeEmployeeCount = await payBandRepository.countActiveEmployeesByPair(
        existing.orgLevelId,
        existing.jobGroupId,
        transaction
      );

      if (activeEmployeeCount > 0) {
        const label =
          existing.orgLevel?.code && existing.jobGroup?.code
            ? `${existing.orgLevel.code} · ${existing.jobGroup.code}`
            : 'this pay band';
        throw new ConflictError(
          `Cannot delete pay band "${label}" because it is referenced by ${activeEmployeeCount} active employee${activeEmployeeCount === 1 ? '' : 's'}.`,
          'PAY_BAND_IN_USE'
        );
      }

      await payBandRepository.delete(existing, transaction);
    });
  },
};
