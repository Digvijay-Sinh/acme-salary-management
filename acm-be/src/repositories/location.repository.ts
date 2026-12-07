import { Op, Transaction } from 'sequelize';
import { Currency } from '../models/Currency';
import { Employee } from '../models/Employee';
import { Location } from '../models/Location';

const LOCATION_ATTRIBUTES = [
  'id',
  'country',
  'payMultiplier',
  'currencyCode',
  'createdAt',
  'updatedAt',
] as const;

const CURRENCY_INCLUDE = {
  model: Currency,
  as: 'currency',
  attributes: ['code', 'name', 'symbol', 'usdExchangeRate'],
};

export interface CreateLocationRecord {
  country: string;
  payMultiplier: string;
  currencyCode: string;
}

export interface UpdateLocationRecord {
  country?: string;
  payMultiplier?: string;
  currencyCode?: string;
}

export const locationRepository = {
  async findAll(search?: string, limit = 100, offset = 0): Promise<Location[]> {
    const trimmedSearch = search?.trim();
    const where = trimmedSearch
      ? {
          [Op.or]: [
            { country: { [Op.iLike]: `%${trimmedSearch}%` } },
            { currencyCode: { [Op.iLike]: `%${trimmedSearch}%` } },
          ],
        }
      : undefined;

    return Location.findAll({
      attributes: [...LOCATION_ATTRIBUTES],
      include: [CURRENCY_INCLUDE],
      where,
      order: [['country', 'ASC']],
      limit,
      offset,
    });
  },

  async findById(id: string, transaction?: Transaction): Promise<Location | null> {
    return Location.findByPk(id, {
      attributes: [...LOCATION_ATTRIBUTES],
      include: [CURRENCY_INCLUDE],
      transaction,
    });
  },

  async findByCountry(
    country: string,
    excludeId?: string,
    transaction?: Transaction
  ): Promise<Location | null> {
    return Location.findOne({
      attributes: [...LOCATION_ATTRIBUTES],
      where: excludeId
        ? { country: { [Op.iLike]: country }, id: { [Op.ne]: excludeId } }
        : { country: { [Op.iLike]: country } },
      transaction,
    });
  },

  async create(data: CreateLocationRecord, transaction: Transaction): Promise<Location> {
    const created = await Location.create(data, { transaction });
    const withCurrency = await locationRepository.findById(created.id, transaction);
    return withCurrency ?? created;
  },

  async update(
    location: Location,
    data: UpdateLocationRecord,
    transaction: Transaction
  ): Promise<Location> {
    await location.update(data, { transaction });
    const withCurrency = await locationRepository.findById(location.id, transaction);
    return withCurrency ?? location;
  },

  async delete(location: Location, transaction: Transaction): Promise<void> {
    await location.destroy({ transaction });
  },

  async countEmployeeReferences(locationId: string, transaction?: Transaction): Promise<number> {
    return Employee.count({
      where: { locationId },
      transaction,
    });
  },
};
