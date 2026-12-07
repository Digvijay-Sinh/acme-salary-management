import { sequelize } from '../config/database';
import { BadRequestError, NotFoundError } from '../errors';
import { Currency } from '../models/Currency';
import { currencyRepository } from '../repositories/currency.repository';
import { CurrencyDto, UpdateCurrencyRateInput } from '../types/currency.types';
import { toIsoString } from '../utils/date';

const LOCKED_BASE_CURRENCY_CODE = 'USD';

function toCurrencyDto(currency: Currency): CurrencyDto {
  return {
    code: currency.code,
    name: currency.name,
    symbol: currency.symbol,
    usdExchangeRate: Number(currency.usdExchangeRate),
    createdAt: toIsoString(currency.createdAt),
    updatedAt: toIsoString(currency.updatedAt),
  };
}

export const currencyService = {
  async listCurrencies(limit?: number, offset?: number): Promise<CurrencyDto[]> {
    const records = await currencyRepository.findAll(limit, offset);
    return records.map(toCurrencyDto);
  },

  async updateCurrencyRate(code: string, input: UpdateCurrencyRateInput): Promise<CurrencyDto> {
    if (code === LOCKED_BASE_CURRENCY_CODE) {
      throw new BadRequestError(
        'USD is the base currency and its exchange rate is locked at 1.000000',
        'CURRENCY_USD_LOCKED'
      );
    }

    const updated = await sequelize.transaction(async (transaction) => {
      const existing = await currencyRepository.findByCode(code, transaction);
      if (!existing) {
        throw new NotFoundError(`Currency "${code}" not found`, 'CURRENCY_NOT_FOUND');
      }

      return currencyRepository.updateExchangeRate(
        existing,
        input.usdExchangeRate.toFixed(6),
        transaction
      );
    });

    return toCurrencyDto(updated);
  },
};
