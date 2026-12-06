import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictError, NotFoundError } from '../errors';
import { OrgLevel } from '../models/OrgLevel';

const mockTx = { id: 'tx-1' };
const mockTransaction = vi.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb(mockTx));

const mockFindAll = vi.fn();
const mockFindById = vi.fn();
const mockFindByCode = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();
const mockCountPayBandReferences = vi.fn();
const mockCountEmployeeReferences = vi.fn();

vi.mock('../config/database', () => ({
  sequelize: {
    transaction: (cb: (tx: unknown) => Promise<unknown>) => mockTransaction(cb),
  },
}));

vi.mock('../repositories/orgLevel.repository', () => ({
  orgLevelRepository: {
    findAll: (...args: unknown[]) => mockFindAll(...args),
    findById: (...args: unknown[]) => mockFindById(...args),
    findByCode: (...args: unknown[]) => mockFindByCode(...args),
    create: (...args: unknown[]) => mockCreate(...args),
    update: (...args: unknown[]) => mockUpdate(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
    countPayBandReferences: (...args: unknown[]) => mockCountPayBandReferences(...args),
    countEmployeeReferences: (...args: unknown[]) => mockCountEmployeeReferences(...args),
  },
}));

import { orgLevelService } from './orgLevel.service';

function makeOrgLevel(overrides: Partial<OrgLevel> = {}): OrgLevel {
  return {
    id: '550e8400-e29b-41d4-a716-446655440000',
    code: 'IC4',
    name: 'Senior Engineer',
    rankOrder: 4,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  } as OrgLevel;
}

describe('orgLevelService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists org levels mapped to DTOs', async () => {
    mockFindAll.mockResolvedValue([
      makeOrgLevel({ code: 'IC4', rankOrder: 4 }),
      makeOrgLevel({ id: 'id-2', code: 'M4', name: 'Engineering Manager', rankOrder: 4 }),
    ]);

    const result = await orgLevelService.listOrgLevels('4');

    expect(mockFindAll).toHaveBeenCalledWith('4', undefined, undefined);
    expect(result).toHaveLength(2);
    expect(result[0]?.code).toBe('IC4');
    expect(result[1]?.code).toBe('M4');
  });

  it('throws NotFoundError when getOrgLevelById misses', async () => {
    mockFindById.mockResolvedValue(null);

    await expect(
      orgLevelService.getOrgLevelById('550e8400-e29b-41d4-a716-446655440000')
    ).rejects.toThrow(NotFoundError);
  });

  it('creates org level inside a transaction when code is unique', async () => {
    mockFindByCode.mockResolvedValue(null);
    const created = makeOrgLevel();
    mockCreate.mockResolvedValue(created);

    const result = await orgLevelService.createOrgLevel({
      code: 'IC4',
      name: 'Senior Engineer',
      rankOrder: 4,
    });

    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockFindByCode).toHaveBeenCalledWith('IC4', undefined, mockTx);
    expect(mockCreate).toHaveBeenCalledWith(
      { code: 'IC4', name: 'Senior Engineer', rankOrder: 4 },
      mockTx
    );
    expect(result.code).toBe('IC4');
  });

  it('throws ConflictError on duplicate code during create', async () => {
    mockFindByCode.mockResolvedValue(makeOrgLevel());

    await expect(
      orgLevelService.createOrgLevel({ code: 'IC4', name: 'Duplicate', rankOrder: 4 })
    ).rejects.toThrow(ConflictError);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('updates org level and allows keeping the same code', async () => {
    const existing = makeOrgLevel();
    mockFindById.mockResolvedValue(existing);
    mockUpdate.mockResolvedValue(makeOrgLevel({ name: 'Staff Engineer' }));

    const result = await orgLevelService.updateOrgLevel(existing.id, {
      code: 'IC4',
      name: 'Staff Engineer',
    });

    expect(mockFindByCode).not.toHaveBeenCalled();
    expect(mockUpdate).toHaveBeenCalledWith(
      existing,
      { code: 'IC4', name: 'Staff Engineer' },
      mockTx
    );
    expect(result.name).toBe('Staff Engineer');
  });

  it('throws ConflictError when changing code to an existing code', async () => {
    const existing = makeOrgLevel({ id: 'id-1', code: 'IC4' });
    mockFindById.mockResolvedValue(existing);
    mockFindByCode.mockResolvedValue(makeOrgLevel({ id: 'id-2', code: 'IC5' }));

    await expect(orgLevelService.updateOrgLevel('id-1', { code: 'IC5' })).rejects.toThrow(
      ConflictError
    );
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('blocks deletion with ConflictError when referenced by pay bands or employees', async () => {
    const existing = makeOrgLevel();
    mockFindById.mockResolvedValue(existing);
    mockCountPayBandReferences.mockResolvedValue(2);
    mockCountEmployeeReferences.mockResolvedValue(5);

    await expect(orgLevelService.deleteOrgLevel(existing.id)).rejects.toThrow(
      /referenced by 2 pay bands and 5 employees/
    );
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it('soft-deletes org level inside transaction when unreferenced', async () => {
    const existing = makeOrgLevel();
    mockFindById.mockResolvedValue(existing);
    mockCountPayBandReferences.mockResolvedValue(0);
    mockCountEmployeeReferences.mockResolvedValue(0);
    mockDelete.mockResolvedValue(undefined);

    await orgLevelService.deleteOrgLevel(existing.id);

    expect(mockDelete).toHaveBeenCalledWith(existing, mockTx);
  });
});
