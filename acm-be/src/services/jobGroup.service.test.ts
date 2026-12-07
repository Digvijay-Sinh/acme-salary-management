import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictError, NotFoundError } from '../errors';
import { JobGroup } from '../models/JobGroup';
import { jobGroupService } from './jobGroup.service';

const mockTx = { id: 'tx-1' };
const mockTransaction = vi.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb(mockTx));

const mockFindAll = vi.fn();
const mockFindById = vi.fn();
const mockFindByCode = vi.fn();
const mockFindByName = vi.fn();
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

vi.mock('../repositories/jobGroup.repository', () => ({
  jobGroupRepository: {
    findAll: (...args: unknown[]) => mockFindAll(...args),
    findById: (...args: unknown[]) => mockFindById(...args),
    findByCode: (...args: unknown[]) => mockFindByCode(...args),
    findByName: (...args: unknown[]) => mockFindByName(...args),
    create: (...args: unknown[]) => mockCreate(...args),
    update: (...args: unknown[]) => mockUpdate(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
    countPayBandReferences: (...args: unknown[]) => mockCountPayBandReferences(...args),
    countEmployeeReferences: (...args: unknown[]) => mockCountEmployeeReferences(...args),
  },
}));

function makeJobGroup(overrides: Partial<JobGroup> = {}): JobGroup {
  return {
    id: '550e8400-e29b-41d4-a716-446655440010',
    code: 'ENG',
    name: 'Engineering',
    description: 'Software engineering roles',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  } as JobGroup;
}

describe('jobGroupService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists job groups mapped to DTOs', async () => {
    mockFindAll.mockResolvedValue([makeJobGroup()]);

    const result = await jobGroupService.listJobGroups('ENG', 50, 0);

    expect(mockFindAll).toHaveBeenCalledWith('ENG', 50, 0);
    expect(result).toEqual([
      {
        id: '550e8400-e29b-41d4-a716-446655440010',
        code: 'ENG',
        name: 'Engineering',
        description: 'Software engineering roles',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
  });

  it('throws NotFoundError when getJobGroupById does not find record', async () => {
    mockFindById.mockResolvedValue(null);

    await expect(jobGroupService.getJobGroupById('missing-id')).rejects.toThrow(NotFoundError);
  });

  it('creates job group transactionally when code and name are unique', async () => {
    const created = makeJobGroup({ description: null });
    mockFindByCode.mockResolvedValue(null);
    mockFindByName.mockResolvedValue(null);
    mockCreate.mockResolvedValue(created);

    const result = await jobGroupService.createJobGroup({
      code: 'ENG',
      name: 'Engineering',
      description: '   ',
    });

    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockFindByCode).toHaveBeenCalledWith('ENG', undefined, mockTx);
    expect(mockFindByName).toHaveBeenCalledWith('Engineering', undefined, mockTx);
    expect(mockCreate).toHaveBeenCalledWith(
      { code: 'ENG', name: 'Engineering', description: null },
      mockTx
    );
    expect(result.description).toBeNull();
  });

  it('throws ConflictError on duplicate code or duplicate name during create', async () => {
    mockFindByCode.mockResolvedValue(makeJobGroup());

    await expect(
      jobGroupService.createJobGroup({ code: 'ENG', name: 'Platform' })
    ).rejects.toThrow(ConflictError);

    mockFindByCode.mockResolvedValue(null);
    mockFindByName.mockResolvedValue(makeJobGroup());

    await expect(
      jobGroupService.createJobGroup({ code: 'PLAT', name: 'Engineering' })
    ).rejects.toThrow(ConflictError);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('updates job group and checks uniqueness only for changed code or name', async () => {
    const existing = makeJobGroup();
    const updated = makeJobGroup({ name: 'Core Engineering', description: 'Updated' });
    mockFindById.mockResolvedValue(existing);
    mockFindByName.mockResolvedValue(null);
    mockUpdate.mockResolvedValue(updated);

    const result = await jobGroupService.updateJobGroup(existing.id, {
      code: 'ENG',
      name: 'Core Engineering',
      description: 'Updated',
    });

    expect(mockFindByCode).not.toHaveBeenCalled();
    expect(mockFindByName).toHaveBeenCalledWith('Core Engineering', existing.id, mockTx);
    expect(mockUpdate).toHaveBeenCalledWith(
      existing,
      { code: 'ENG', name: 'Core Engineering', description: 'Updated' },
      mockTx
    );
    expect(result.name).toBe('Core Engineering');
  });

  it('blocks deletion with ConflictError when referenced by pay bands or employees', async () => {
    const existing = makeJobGroup();
    mockFindById.mockResolvedValue(existing);
    mockCountPayBandReferences.mockResolvedValue(2);
    mockCountEmployeeReferences.mockResolvedValue(1);

    await expect(jobGroupService.deleteJobGroup(existing.id)).rejects.toThrow(
      'Cannot delete job group "ENG" because it is referenced by 2 pay bands and 1 employee.'
    );
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it('deletes job group transactionally when unreferenced', async () => {
    const existing = makeJobGroup();
    mockFindById.mockResolvedValue(existing);
    mockCountPayBandReferences.mockResolvedValue(0);
    mockCountEmployeeReferences.mockResolvedValue(0);
    mockDelete.mockResolvedValue(undefined);

    await jobGroupService.deleteJobGroup(existing.id);

    expect(mockDelete).toHaveBeenCalledWith(existing, mockTx);
  });
});
