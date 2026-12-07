import { Transaction } from 'sequelize';
import { sequelize } from '../config/database';
import { ConflictError, NotFoundError } from '../errors';
import { JobGroup } from '../models/JobGroup';
import { jobGroupRepository } from '../repositories/jobGroup.repository';
import {
  CreateJobGroupInput,
  JobGroupDto,
  UpdateJobGroupInput,
} from '../types/jobGroup.types';
import { toIsoString } from '../utils/date';

function toJobGroupDto(jobGroup: JobGroup): JobGroupDto {
  return {
    id: jobGroup.id,
    code: jobGroup.code,
    name: jobGroup.name,
    description: jobGroup.description ?? null,
    createdAt: toIsoString(jobGroup.createdAt),
    updatedAt: toIsoString(jobGroup.updatedAt),
  };
}

function normalizeDescription(description: string | null | undefined): string | null | undefined {
  if (description === undefined) {
    return undefined;
  }
  const trimmed = description?.trim();
  return trimmed ? trimmed : null;
}

function buildInUseMessage(code: string, payBandCount: number, employeeCount: number): string {
  const references: string[] = [];
  if (payBandCount > 0) {
    references.push(`${payBandCount} pay band${payBandCount === 1 ? '' : 's'}`);
  }
  if (employeeCount > 0) {
    references.push(`${employeeCount} employee${employeeCount === 1 ? '' : 's'}`);
  }
  return `Cannot delete job group "${code}" because it is referenced by ${references.join(' and ')}.`;
}

async function assertUniqueCodeAndName(
  code: string | undefined,
  name: string | undefined,
  excludeId: string | undefined,
  transaction: Transaction
): Promise<void> {
  if (code !== undefined) {
    const existingCode = await jobGroupRepository.findByCode(code, excludeId, transaction);
    if (existingCode) {
      throw new ConflictError(
        `Job group with code "${code}" already exists`,
        'JOB_GROUP_CONFLICT'
      );
    }
  }

  if (name !== undefined) {
    const existingName = await jobGroupRepository.findByName(name, excludeId, transaction);
    if (existingName) {
      throw new ConflictError(
        `Job group with name "${name}" already exists`,
        'JOB_GROUP_CONFLICT'
      );
    }
  }
}

export const jobGroupService = {
  async listJobGroups(search?: string, limit?: number, offset?: number): Promise<JobGroupDto[]> {
    const records = await jobGroupRepository.findAll(search, limit, offset);
    return records.map(toJobGroupDto);
  },

  async getJobGroupById(id: string): Promise<JobGroupDto> {
    const record = await jobGroupRepository.findById(id);
    if (!record) {
      throw new NotFoundError('Job group not found', 'JOB_GROUP_NOT_FOUND');
    }
    return toJobGroupDto(record);
  },

  async createJobGroup(input: CreateJobGroupInput): Promise<JobGroupDto> {
    const normalizedInput: CreateJobGroupInput = {
      code: input.code,
      name: input.name,
      description: normalizeDescription(input.description) ?? null,
    };

    const created = await sequelize.transaction(async (transaction) => {
      await assertUniqueCodeAndName(normalizedInput.code, normalizedInput.name, undefined, transaction);
      return jobGroupRepository.create(normalizedInput, transaction);
    });

    return toJobGroupDto(created);
  },

  async updateJobGroup(id: string, input: UpdateJobGroupInput): Promise<JobGroupDto> {
    const normalizedInput: UpdateJobGroupInput = {
      ...(input.code !== undefined ? { code: input.code } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined
        ? { description: normalizeDescription(input.description) }
        : {}),
    };

    const updated = await sequelize.transaction(async (transaction) => {
      const existing = await jobGroupRepository.findById(id, transaction);
      if (!existing) {
        throw new NotFoundError('Job group not found', 'JOB_GROUP_NOT_FOUND');
      }

      const codeToCheck =
        normalizedInput.code !== undefined && normalizedInput.code !== existing.code
          ? normalizedInput.code
          : undefined;
      const nameToCheck =
        normalizedInput.name !== undefined && normalizedInput.name !== existing.name
          ? normalizedInput.name
          : undefined;

      await assertUniqueCodeAndName(codeToCheck, nameToCheck, id, transaction);

      return jobGroupRepository.update(existing, normalizedInput, transaction);
    });

    return toJobGroupDto(updated);
  },

  async deleteJobGroup(id: string): Promise<void> {
    await sequelize.transaction(async (transaction) => {
      const existing = await jobGroupRepository.findById(id, transaction);
      if (!existing) {
        throw new NotFoundError('Job group not found', 'JOB_GROUP_NOT_FOUND');
      }

      const [payBandCount, employeeCount] = await Promise.all([
        jobGroupRepository.countPayBandReferences(id, transaction),
        jobGroupRepository.countEmployeeReferences(id, transaction),
      ]);

      if (payBandCount > 0 || employeeCount > 0) {
        throw new ConflictError(
          buildInUseMessage(existing.code, payBandCount, employeeCount),
          'JOB_GROUP_IN_USE'
        );
      }

      await jobGroupRepository.delete(existing, transaction);
    });
  },
};
