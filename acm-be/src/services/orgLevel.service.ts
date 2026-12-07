import { sequelize } from '../config/database';
import { ConflictError, NotFoundError } from '../errors';
import { OrgLevel } from '../models/OrgLevel';
import { orgLevelRepository } from '../repositories/orgLevel.repository';
import {
  CreateOrgLevelInput,
  OrgLevelDto,
  UpdateOrgLevelInput,
} from '../types/orgLevel.types';

function toOrgLevelDto(orgLevel: OrgLevel): OrgLevelDto {
  return {
    id: orgLevel.id,
    code: orgLevel.code,
    name: orgLevel.name,
    rankOrder: orgLevel.rankOrder,
    createdAt:
      orgLevel.createdAt instanceof Date
        ? orgLevel.createdAt.toISOString()
        : String(orgLevel.createdAt),
    updatedAt:
      orgLevel.updatedAt instanceof Date
        ? orgLevel.updatedAt.toISOString()
        : String(orgLevel.updatedAt),
  };
}

function buildInUseMessage(code: string, payBandCount: number, employeeCount: number): string {
  const references: string[] = [];
  if (payBandCount > 0) {
    references.push(`${payBandCount} pay band${payBandCount === 1 ? '' : 's'}`);
  }
  if (employeeCount > 0) {
    references.push(`${employeeCount} employee${employeeCount === 1 ? '' : 's'}`);
  }
  return `Cannot delete org level "${code}" because it is referenced by ${references.join(' and ')}.`;
}

async function assertUniqueCode(
  code: string,
  excludeId: string | undefined,
  transaction: Parameters<typeof orgLevelRepository.findByCode>[2]
): Promise<void> {
  const existing = await orgLevelRepository.findByCode(code, excludeId, transaction);
  if (existing) {
    throw new ConflictError(
      `Org level with code "${code}" already exists`,
      'ORG_LEVEL_CONFLICT'
    );
  }
}

export const orgLevelService = {
  async listOrgLevels(search?: string, limit?: number, offset?: number): Promise<OrgLevelDto[]> {
    const records = await orgLevelRepository.findAll(search, limit, offset);
    return records.map(toOrgLevelDto);
  },

  async getOrgLevelById(id: string): Promise<OrgLevelDto> {
    const record = await orgLevelRepository.findById(id);
    if (!record) {
      throw new NotFoundError('Org level not found', 'ORG_LEVEL_NOT_FOUND');
    }
    return toOrgLevelDto(record);
  },

  async createOrgLevel(input: CreateOrgLevelInput): Promise<OrgLevelDto> {
    const created = await sequelize.transaction(async (transaction) => {
      await assertUniqueCode(input.code, undefined, transaction);
      return orgLevelRepository.create(input, transaction);
    });

    return toOrgLevelDto(created);
  },

  async updateOrgLevel(id: string, input: UpdateOrgLevelInput): Promise<OrgLevelDto> {
    const updated = await sequelize.transaction(async (transaction) => {
      const existing = await orgLevelRepository.findById(id, transaction);
      if (!existing) {
        throw new NotFoundError('Org level not found', 'ORG_LEVEL_NOT_FOUND');
      }

      if (input.code !== undefined && input.code !== existing.code) {
        await assertUniqueCode(input.code, id, transaction);
      }

      return orgLevelRepository.update(existing, input, transaction);
    });

    return toOrgLevelDto(updated);
  },

  async deleteOrgLevel(id: string): Promise<void> {
    await sequelize.transaction(async (transaction) => {
      const existing = await orgLevelRepository.findById(id, transaction);
      if (!existing) {
        throw new NotFoundError('Org level not found', 'ORG_LEVEL_NOT_FOUND');
      }

      const [payBandCount, employeeCount] = await Promise.all([
        orgLevelRepository.countPayBandReferences(id, transaction),
        orgLevelRepository.countEmployeeReferences(id, transaction),
      ]);

      if (payBandCount > 0 || employeeCount > 0) {
        throw new ConflictError(
          buildInUseMessage(existing.code, payBandCount, employeeCount),
          'ORG_LEVEL_IN_USE'
        );
      }

      await orgLevelRepository.delete(existing, transaction);
    });
  },
};
