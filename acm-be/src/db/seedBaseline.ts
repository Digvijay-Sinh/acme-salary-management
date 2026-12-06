import { Transaction } from 'sequelize';
import { closeDatabase, connectDatabase } from '../config/database';
import { Currency, Department, sequelize } from '../models';
import { logger } from '../utils/logger';

export interface BaselineCurrencySeed {
  code: string;
  name: string;
  symbol: string;
  usdExchangeRate: string;
}

export interface BaselineDepartmentSeed {
  code: string;
  name: string;
}

export const BASE_CURRENCY_CODE = 'USD';
export const BASE_CURRENCY_USD_RATE = '1.000000';

export const BASELINE_CURRENCIES: readonly BaselineCurrencySeed[] = [
  { code: BASE_CURRENCY_CODE, name: 'US Dollar', symbol: '$', usdExchangeRate: BASE_CURRENCY_USD_RATE },
  { code: 'GBP', name: 'British Pound', symbol: '£', usdExchangeRate: '0.790000' },
  { code: 'EUR', name: 'Euro', symbol: '€', usdExchangeRate: '0.920000' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', usdExchangeRate: '83.500000' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', usdExchangeRate: '1.360000' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', usdExchangeRate: '1.520000' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', usdExchangeRate: '1.340000' },
];

export const BASELINE_DEPARTMENTS: readonly BaselineDepartmentSeed[] = [
  { code: 'ENG', name: 'Engineering' },
  { code: 'PROD', name: 'Product' },
  { code: 'DES', name: 'Design' },
  { code: 'SLS', name: 'Sales' },
  { code: 'MKT', name: 'Marketing' },
  { code: 'PEOPLE', name: 'People Operations' },
  { code: 'FIN', name: 'Finance' },
];

export interface SeedBaselineResult {
  currenciesCreated: number;
  departmentsCreated: number;
}

export async function seedBaselineData(
  externalTransaction?: Transaction
): Promise<SeedBaselineResult> {
  const runInTransaction = async (transaction: Transaction): Promise<SeedBaselineResult> => {
    let currenciesCreated = 0;
    let departmentsCreated = 0;

    for (const currency of BASELINE_CURRENCIES) {
      const existing = await Currency.findByPk(currency.code, {
        paranoid: false,
        transaction,
      });

      if (!existing) {
        await Currency.create(currency, { transaction });
        currenciesCreated += 1;
        continue;
      }

      if (existing.deletedAt) {
        await existing.restore({ transaction });
      }

      if (currency.code === BASE_CURRENCY_CODE && existing.usdExchangeRate !== BASE_CURRENCY_USD_RATE) {
        await existing.update({ usdExchangeRate: BASE_CURRENCY_USD_RATE }, { transaction });
      }
    }

    for (const department of BASELINE_DEPARTMENTS) {
      const existing = await Department.findOne({
        where: { code: department.code },
        paranoid: false,
        transaction,
      });

      if (!existing) {
        await Department.create(department, { transaction });
        departmentsCreated += 1;
        continue;
      }

      if (existing.deletedAt) {
        await existing.restore({ transaction });
      }
    }

    return { currenciesCreated, departmentsCreated };
  };

  if (externalTransaction) {
    return runInTransaction(externalTransaction);
  }

  return sequelize.transaction(runInTransaction);
}

if (require.main === module) {
  connectDatabase()
    .then(() => seedBaselineData())
    .then((result) => {
      logger.info('Baseline currencies and departments seeded', result);
    })
    .catch((error) => {
      logger.error('Failed to seed baseline currencies and departments', { error });
      process.exitCode = 1;
    })
    .finally(async () => {
      await closeDatabase();
    });
}
