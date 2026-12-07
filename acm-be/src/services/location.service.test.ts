import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, ConflictError, NotFoundError } from '../errors';
import { Currency } from '../models/Currency';
import { Location } from '../models/Location';
import { locationService } from './location.service';

const mockTx = { id: 'tx-loc-1' };
const mockTransaction = vi.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb(mockTx));

const mockFindAll = vi.fn();
const mockFindById = vi.fn();
const mockFindByCountry = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();
const mockCountEmployeeReferences = vi.fn();
const mockCurrencyFindByCode = vi.fn();

vi.mock('../config/database', () => ({
  sequelize: {
    transaction: (cb: (tx: unknown) => Promise<unknown>) => mockTransaction(cb),
  },
}));

vi.mock('../repositories/location.repository', () => ({
  locationRepository: {
    findAll: (...args: unknown[]) => mockFindAll(...args),
    findById: (...args: unknown[]) => mockFindById(...args),
    findByCountry: (...args: unknown[]) => mockFindByCountry(...args),
    create: (...args: unknown[]) => mockCreate(...args),
    update: (...args: unknown[]) => mockUpdate(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
    countEmployeeReferences: (...args: unknown[]) => mockCountEmployeeReferences(...args),
  },
}));

vi.mock('../repositories/currency.repository', () => ({
  currencyRepository: {
    findByCode: (...args: unknown[]) => mockCurrencyFindByCode(...args),
  },
}));

function makeLocation(overrides: Partial<Location> = {}): Location {
  return {
    id: '550e8400-e29b-41d4-a716-446655440020',
    country: 'India',
    payMultiplier: '0.4500',
    currencyCode: 'INR',
    currency: {
      code: 'INR',
      name: 'Indian Rupee',
      symbol: '₹',
      usdExchangeRate: '83.500000',
    } as Currency,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  } as Location;
}

describe('locationService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists locations with eager-loaded currency mapped to DTOs', async () => {
    mockFindAll.mockResolvedValue([makeLocation()]);

    const result = await locationService.listLocations('India', 100, 0);

    expect(mockFindAll).toHaveBeenCalledWith('India', 100, 0);
    expect(result).toEqual([
      {
        id: '550e8400-e29b-41d4-a716-446655440020',
        country: 'India',
        payMultiplier: 0.45,
        currencyCode: 'INR',
        currency: {
          code: 'INR',
          name: 'Indian Rupee',
          symbol: '₹',
          usdExchangeRate: 83.5,
        },
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
  });

  it('throws NotFoundError when location id does not exist', async () => {
    mockFindById.mockResolvedValue(null);

    await expect(locationService.getLocationById('missing')).rejects.toThrow(NotFoundError);
  });

  it('creates location transactionally after validating unique country and existing currencyCode', async () => {
    const created = makeLocation();
    mockFindByCountry.mockResolvedValue(null);
    mockCurrencyFindByCode.mockResolvedValue({ code: 'INR' } as Currency);
    mockCreate.mockResolvedValue(created);

    const result = await locationService.createLocation({
      country: 'India',
      payMultiplier: 0.45,
      currencyCode: 'INR',
    });

    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockCreate).toHaveBeenCalledWith(
      { country: 'India', payMultiplier: '0.4500', currencyCode: 'INR' },
      mockTx
    );
    expect(result.currency.symbol).toBe('₹');
  });

  it('rejects duplicate country with ConflictError and unknown currencyCode with BadRequestError', async () => {
    mockFindByCountry.mockResolvedValue(makeLocation());
    await expect(
      locationService.createLocation({
        country: 'India',
        payMultiplier: 0.45,
        currencyCode: 'INR',
      })
    ).rejects.toThrow(ConflictError);

    mockFindByCountry.mockResolvedValue(null);
    mockCurrencyFindByCode.mockResolvedValue(null);
    await expect(
      locationService.createLocation({
        country: 'Japan',
        payMultiplier: 0.9,
        currencyCode: 'JPY',
      })
    ).rejects.toThrow(BadRequestError);
  });

  it('blocks deletion with ConflictError when referenced by employees and deletes when unreferenced', async () => {
    const existing = makeLocation();
    mockFindById.mockResolvedValue(existing);
    mockCountEmployeeReferences.mockResolvedValue(3);

    await expect(locationService.deleteLocation(existing.id)).rejects.toThrow(
      'Cannot delete location "India" because it is referenced by 3 employees.'
    );
    expect(mockDelete).not.toHaveBeenCalled();

    mockCountEmployeeReferences.mockResolvedValue(0);
    mockDelete.mockResolvedValue(undefined);

    await locationService.deleteLocation(existing.id);
    expect(mockDelete).toHaveBeenCalledWith(existing, mockTx);
  });
});
