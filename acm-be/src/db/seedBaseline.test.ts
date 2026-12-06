import { Transaction } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Currency, Department } from '../models';
import {
  BASELINE_CURRENCIES,
  BASELINE_DEPARTMENTS,
  seedBaselineData,
} from './seedBaseline';

describe('seedBaselineData', () => {
  const fakeTx = { id: 'tx-seed' } as unknown as Transaction;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('creates all baseline currencies (with USD at 1.000000) and departments when absent', async () => {
    vi.spyOn(Currency, 'findByPk').mockResolvedValue(null);
    const currencyCreate = vi.spyOn(Currency, 'create').mockResolvedValue({} as never);

    vi.spyOn(Department, 'findOne').mockResolvedValue(null);
    const departmentCreate = vi.spyOn(Department, 'create').mockResolvedValue({} as never);

    const result = await seedBaselineData(fakeTx);

    expect(result).toEqual({
      currenciesCreated: BASELINE_CURRENCIES.length,
      departmentsCreated: BASELINE_DEPARTMENTS.length,
    });
    expect(currencyCreate).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'USD', usdExchangeRate: '1.000000' }),
      { transaction: fakeTx }
    );
    expect(departmentCreate).toHaveBeenCalledTimes(BASELINE_DEPARTMENTS.length);
  });

  it('is idempotent when all currencies and departments already exist', async () => {
    vi.spyOn(Currency, 'findByPk').mockImplementation(async (code) => {
      const match = BASELINE_CURRENCIES.find((c) => c.code === code);
      return match ? ({ ...match, deletedAt: null } as unknown as Currency) : null;
    });
    const currencyCreate = vi.spyOn(Currency, 'create').mockResolvedValue({} as never);

    vi.spyOn(Department, 'findOne').mockResolvedValue({
      deletedAt: null,
    } as unknown as Department);
    const departmentCreate = vi.spyOn(Department, 'create').mockResolvedValue({} as never);

    const result = await seedBaselineData(fakeTx);

    expect(result).toEqual({ currenciesCreated: 0, departmentsCreated: 0 });
    expect(currencyCreate).not.toHaveBeenCalled();
    expect(departmentCreate).not.toHaveBeenCalled();
  });

  it('restores soft-deleted records and locks USD rate to 1.000000', async () => {
    const restoreCurrency = vi.fn().mockResolvedValue(undefined);
    const updateCurrency = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(Currency, 'findByPk').mockImplementation(async (code) => {
      if (code === 'USD') {
        return {
          code: 'USD',
          usdExchangeRate: '1.250000',
          deletedAt: new Date(),
          restore: restoreCurrency,
          update: updateCurrency,
        } as unknown as Currency;
      }
      return { code, usdExchangeRate: '1.000000', deletedAt: null } as unknown as Currency;
    });

    const restoreDepartment = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(Department, 'findOne').mockResolvedValue({
      deletedAt: new Date(),
      restore: restoreDepartment,
    } as unknown as Department);

    const result = await seedBaselineData(fakeTx);

    expect(result).toEqual({ currenciesCreated: 0, departmentsCreated: 0 });
    expect(restoreCurrency).toHaveBeenCalledWith({ transaction: fakeTx });
    expect(updateCurrency).toHaveBeenCalledWith(
      { usdExchangeRate: '1.000000' },
      { transaction: fakeTx }
    );
    expect(restoreDepartment).toHaveBeenCalledTimes(BASELINE_DEPARTMENTS.length);
  });
});
