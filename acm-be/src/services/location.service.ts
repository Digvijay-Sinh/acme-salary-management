import { Transaction } from 'sequelize';
import { sequelize } from '../config/database';
import { BadRequestError, ConflictError, NotFoundError } from '../errors';
import { Location } from '../models/Location';
import { currencyRepository } from '../repositories/currency.repository';
import { locationRepository } from '../repositories/location.repository';
import {
  CreateLocationInput,
  LocationDto,
  UpdateLocationInput,
} from '../types/location.types';
import { toIsoString } from '../utils/date';

function toLocationDto(location: Location): LocationDto {
  const currency = location.currency;
  return {
    id: location.id,
    country: location.country,
    payMultiplier: Number(location.payMultiplier),
    currencyCode: location.currencyCode,
    currency: currency
      ? {
          code: currency.code,
          name: currency.name,
          symbol: currency.symbol,
          usdExchangeRate: Number(currency.usdExchangeRate),
        }
      : {
          code: location.currencyCode,
          name: location.currencyCode,
          symbol: location.currencyCode,
          usdExchangeRate: 1,
        },
    createdAt: toIsoString(location.createdAt),
    updatedAt: toIsoString(location.updatedAt),
  };
}

async function assertUniqueCountry(
  country: string,
  excludeId: string | undefined,
  transaction: Transaction
): Promise<void> {
  const existing = await locationRepository.findByCountry(country, excludeId, transaction);
  if (existing) {
    throw new ConflictError(
      `Location for country "${country}" already exists`,
      'LOCATION_CONFLICT'
    );
  }
}

async function assertValidCurrencyCode(
  currencyCode: string,
  transaction: Transaction
): Promise<void> {
  const currency = await currencyRepository.findByCode(currencyCode, transaction);
  if (!currency) {
    throw new BadRequestError(
      `Currency "${currencyCode}" does not exist`,
      'INVALID_CURRENCY_CODE'
    );
  }
}

export const locationService = {
  async listLocations(search?: string, limit?: number, offset?: number): Promise<LocationDto[]> {
    const records = await locationRepository.findAll(search, limit, offset);
    return records.map(toLocationDto);
  },

  async getLocationById(id: string): Promise<LocationDto> {
    const record = await locationRepository.findById(id);
    if (!record) {
      throw new NotFoundError('Location not found', 'LOCATION_NOT_FOUND');
    }
    return toLocationDto(record);
  },

  async createLocation(input: CreateLocationInput): Promise<LocationDto> {
    const created = await sequelize.transaction(async (transaction) => {
      await assertUniqueCountry(input.country, undefined, transaction);
      await assertValidCurrencyCode(input.currencyCode, transaction);

      return locationRepository.create(
        {
          country: input.country,
          payMultiplier: input.payMultiplier.toFixed(4),
          currencyCode: input.currencyCode,
        },
        transaction
      );
    });

    return toLocationDto(created);
  },

  async updateLocation(id: string, input: UpdateLocationInput): Promise<LocationDto> {
    const updated = await sequelize.transaction(async (transaction) => {
      const existing = await locationRepository.findById(id, transaction);
      if (!existing) {
        throw new NotFoundError('Location not found', 'LOCATION_NOT_FOUND');
      }

      if (input.country !== undefined && input.country.toLowerCase() !== existing.country.toLowerCase()) {
        await assertUniqueCountry(input.country, id, transaction);
      }

      if (input.currencyCode !== undefined && input.currencyCode !== existing.currencyCode) {
        await assertValidCurrencyCode(input.currencyCode, transaction);
      }

      return locationRepository.update(
        existing,
        {
          ...(input.country !== undefined ? { country: input.country } : {}),
          ...(input.payMultiplier !== undefined
            ? { payMultiplier: input.payMultiplier.toFixed(4) }
            : {}),
          ...(input.currencyCode !== undefined ? { currencyCode: input.currencyCode } : {}),
        },
        transaction
      );
    });

    return toLocationDto(updated);
  },

  async deleteLocation(id: string): Promise<void> {
    await sequelize.transaction(async (transaction) => {
      const existing = await locationRepository.findById(id, transaction);
      if (!existing) {
        throw new NotFoundError('Location not found', 'LOCATION_NOT_FOUND');
      }

      const employeeCount = await locationRepository.countEmployeeReferences(id, transaction);
      if (employeeCount > 0) {
        throw new ConflictError(
          `Cannot delete location "${existing.country}" because it is referenced by ${employeeCount} employee${employeeCount === 1 ? '' : 's'}.`,
          'LOCATION_IN_USE'
        );
      }

      await locationRepository.delete(existing, transaction);
    });
  },
};
