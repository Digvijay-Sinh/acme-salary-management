import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, ConflictError, NotFoundError } from '../errors';
import { OrgLevelPayBand } from '../models/OrgLevelPayBand';

const mockTx = { id: 'tx-pay-band-1' };
const mockTransaction = vi.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb(mockTx));

const mockFindAll = vi.fn();
const mockFindById = vi.fn();
const mockFindByPair = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();
const mockCountActiveEmployeesByPair = vi.fn();

const mockFindOrgLevelById = vi.fn();
const mockFindJobGroupById = vi.fn();

vi.mock('../config/database', () => ({
  sequelize: {
    transaction: (cb: (tx: unknown) => Promise<unknown>) => mockTransaction(cb),
  },
}));

vi.mock('../repositories/payBand.repository', () => ({
  payBandRepository: {
    findAll: (...args: unknown[]) => mockFindAll(...args),
    findById: (...args: unknown[]) => mockFindById(...args),
    findByPair: (...args: unknown[]) => mockFindByPair(...args),
    create: (...args: unknown[]) => mockCreate(...args),
    update: (...args: unknown[]) => mockUpdate(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
    countActiveEmployeesByPair: (...args: unknown[]) =>
      mockCountActiveEmployeesByPair(...args),
  },
}));

vi.mock('../repositories/orgLevel.repository', () => ({
  orgLevelRepository: {
    findById: (...args: unknown[]) => mockFindOrgLevelById(...args),
  },
}));

vi.mock('../repositories/jobGroup.repository', () => ({
  jobGroupRepository: {
    findById: (...args: unknown[]) => mockFindJobGroupById(...args),
  },
}));

import { payBandService } from './payBand.service';

const ORG_LEVEL_ID = '550e8400-e29b-41d4-a716-446655440001';
const JOB_GROUP_ID = '550e8400-e29b-41d4-a716-446655440002';
const PAY_BAND_ID = '550e8400-e29b-41d4-a716-446655440003';

function makePayBand(overrides: Partial<OrgLevelPayBand> = {}): OrgLevelPayBand {
  return {
    id: PAY_BAND_ID,
    orgLevelId: ORG_LEVEL_ID,
    jobGroupId: JOB_GROUP_ID,
    minBasePayUsd: '100000.00',
    midBasePayUsd: '125000.00',
    maxBasePayUsd: '150000.00',
    orgLevel: {
      id: ORG_LEVEL_ID,
      code: 'IC4',
      name: 'Senior Engineer',
      rankOrder: 4,
    },
    jobGroup: {
      id: JOB_GROUP_ID,
      code: 'ENG',
      name: 'Engineering',
    },
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  } as OrgLevelPayBand;
}

describe('payBandService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists pay bands mapped to DTOs with numeric USD values', async () => {
    mockFindAll.mockResolvedValue([makePayBand()]);

    const result = await payBandService.listPayBands({ search: 'IC4' });

    expect(mockFindAll).toHaveBeenCalledWith({ search: 'IC4' });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: PAY_BAND_ID,
      minBasePayUsd: 100000,
      midBasePayUsd: 125000,
      maxBasePayUsd: 150000,
      orgLevel: { code: 'IC4', rankOrder: 4 },
      jobGroup: { code: 'ENG', name: 'Engineering' },
    });
  });

  it('throws NotFoundError when getPayBandById does not find record', async () => {
    mockFindById.mockResolvedValue(null);

    await expect(payBandService.getPayBandById(PAY_BAND_ID)).rejects.toThrow(NotFoundError);
  });

  it('creates pay band transactionally when references exist and pair is unique', async () => {
    mockFindOrgLevelById.mockResolvedValue({ id: ORG_LEVEL_ID });
    mockFindJobGroupById.mockResolvedValue({ id: JOB_GROUP_ID });
    mockFindByPair.mockResolvedValue(null);
    mockCreate.mockResolvedValue(makePayBand());

    const result = await payBandService.createPayBand({
      orgLevelId: ORG_LEVEL_ID,
      jobGroupId: JOB_GROUP_ID,
      minBasePayUsd: 100000,
      midBasePayUsd: 125000,
      maxBasePayUsd: 150000,
    });

    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockCreate).toHaveBeenCalledWith(
      {
        orgLevelId: ORG_LEVEL_ID,
        jobGroupId: JOB_GROUP_ID,
        minBasePayUsd: '100000.00',
        midBasePayUsd: '125000.00',
        maxBasePayUsd: '150000.00',
      },
      mockTx
    );
    expect(result.minBasePayUsd).toBe(100000);
  });

  it('throws NotFoundError when orgLevelId or jobGroupId is missing on create', async () => {
    mockFindOrgLevelById.mockResolvedValue(null);
    mockFindJobGroupById.mockResolvedValue({ id: JOB_GROUP_ID });

    await expect(
      payBandService.createPayBand({
        orgLevelId: ORG_LEVEL_ID,
        jobGroupId: JOB_GROUP_ID,
        minBasePayUsd: 100000,
        midBasePayUsd: 125000,
        maxBasePayUsd: 150000,
      })
    ).rejects.toThrow(NotFoundError);
  });

  it('throws ConflictError on duplicate (orgLevelId, jobGroupId) pair', async () => {
    mockFindOrgLevelById.mockResolvedValue({ id: ORG_LEVEL_ID });
    mockFindJobGroupById.mockResolvedValue({ id: JOB_GROUP_ID });
    mockFindByPair.mockResolvedValue(makePayBand());

    await expect(
      payBandService.createPayBand({
        orgLevelId: ORG_LEVEL_ID,
        jobGroupId: JOB_GROUP_ID,
        minBasePayUsd: 100000,
        midBasePayUsd: 125000,
        maxBasePayUsd: 150000,
      })
    ).rejects.toThrow(ConflictError);
  });

  it('merges partial updates and validates 0 <= min <= mid <= max', async () => {
    const existing = makePayBand();
    mockFindById.mockResolvedValue(existing);

    await expect(
      payBandService.updatePayBand(PAY_BAND_ID, { midBasePayUsd: 160000 })
    ).rejects.toThrow(BadRequestError);

    mockUpdate.mockResolvedValue(
      makePayBand({ midBasePayUsd: '130000.00' })
    );
    const updated = await payBandService.updatePayBand(PAY_BAND_ID, {
      midBasePayUsd: 130000,
    });
    expect(updated.midBasePayUsd).toBe(130000);
    expect(mockUpdate).toHaveBeenCalledWith(
      existing,
      {
        minBasePayUsd: '100000.00',
        midBasePayUsd: '130000.00',
        maxBasePayUsd: '150000.00',
      },
      mockTx
    );
  });

  it('blocks deletion with ConflictError when ACTIVE employees match the pair', async () => {
    mockFindById.mockResolvedValue(makePayBand());
    mockCountActiveEmployeesByPair.mockResolvedValue(2);

    await expect(payBandService.deletePayBand(PAY_BAND_ID)).rejects.toThrow(ConflictError);
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it('deletes pay band transactionally when no ACTIVE employees match the pair', async () => {
    const existing = makePayBand();
    mockFindById.mockResolvedValue(existing);
    mockCountActiveEmployeesByPair.mockResolvedValue(0);
    mockDelete.mockResolvedValue(undefined);

    await payBandService.deletePayBand(PAY_BAND_ID);

    expect(mockDelete).toHaveBeenCalledWith(existing, mockTx);
  });
});
