import { Transaction } from 'sequelize';
import { Currency } from '../models/Currency';

const CURRENCY_ATTRIBUTES = [
  'code',
  'name',
  'symbol',
  'usdExchangeRate',
  'createdAt',
  'updatedAt',
] as const;

export const currencyRepository = {
  async findAll(limit = 100, offset = 0): Promise<Currency[]> {
    return Currency.findAll({
      attributes: [...CURRENCY_ATTRIBUTES],
      order: [['code', 'ASC']],
      limit,
      offset,
    });
  },

  async findByCode(code: string, transaction?: Transaction): Promise<Currency | null> {
    return Currency.findByPk(code, {
      attributes: [...CURRENCY_ATTRIBUTES],
      transaction,
    });
  },

  async updateExchangeRate(
    currency: Currency,
    usdExchangeRate: string,
    transaction: Transaction
  ): Promise<Currency> {
    return currency.update({ usdExchangeRate }, { transaction });
  },
};
