import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, NotFoundError } from '../errors';
import { Currency } from '../models/Currency';
import { currencyService } from './currency.service';

const mockTx = { id: 'tx-cur-1' };
const mockTransaction = vi.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb(mockTx));

const mockFindAll = vi.fn();
const mockFindByCode = vi.fn();
const mockUpdateExchangeRate = vi.fn();

vi.mock('../config/database', () => ({
  sequelize: {
    transaction: (cb: (tx: unknown) => Promise<unknown>) => mockTransaction(cb),
  },
}));

vi.mock('../repositories/currency.repository', () => ({
  currencyRepository: {
    findAll: (...args: unknown[]) => mockFindAll(...args),
    findByCode: (...args: unknown[]) => mockFindByCode(...args),
    updateExchangeRate: (...args: unknown[]) => mockUpdateExchangeRate(...args),
  },
}));

function makeCurrency(overrides: Partial<Currency> = {}): Currency {
  return {
    code: 'INR',
    name: 'Indian Rupee',
    symbol: '₹',
    usdExchangeRate: '83.500000',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  } as Currency;
}

describe('currencyService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists currencies mapped to DTOs with numeric exchange rate', async () => {
    mockFindAll.mockResolvedValue([makeCurrency()]);

    const result = await currencyService.listCurrencies(50, 0);

    expect(mockFindAll).toHaveBeenCalledWith(50, 0);
    expect(result).toEqual([
      {
        code: 'INR',
        name: 'Indian Rupee',
        symbol: '₹',
        usdExchangeRate: 83.5,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
  });

  it('rejects updates to locked USD currency with BadRequestError', async () => {
    await expect(
      currencyService.updateCurrencyRate('USD', { usdExchangeRate: 1.5 })
    ).rejects.toThrow(BadRequestError);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it('throws NotFoundError when currency code does not exist', async () => {
    mockFindByCode.mockResolvedValue(null);

    await expect(
      currencyService.updateCurrencyRate('XYZ', { usdExchangeRate: 2.0 })
    ).rejects.toThrow(NotFoundError);
  });

  it('updates exchange rate transactionally formatted to 6 decimals', async () => {
    const existing = makeCurrency();
    mockFindByCode.mockResolvedValue(existing);
    mockUpdateExchangeRate.mockResolvedValue(makeCurrency({ usdExchangeRate: '84.125000' }));

    const result = await currencyService.updateCurrencyRate('INR', {
      usdExchangeRate: 84.125,
    });

    expect(mockUpdateExchangeRate).toHaveBeenCalledWith(existing, '84.125000', mockTx);
    expect(result.usdExchangeRate).toBe(84.125);
  });
});
