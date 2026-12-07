import { describe, expect, it } from 'vitest';
import {
  listCurrenciesValidation,
  updateCurrencyRateValidation,
} from './currency.validator';
import {
  createLocationValidation,
  listLocationsValidation,
  locationIdValidation,
  updateLocationValidation,
} from './location.validator';

describe('currency.validator & location.validator', () => {
  it('validates currency list query and PATCH rate with up to 6 decimals', () => {
    const listRes = listCurrenciesValidation.query!.validate({}, listCurrenciesValidation.options);
    expect(listRes.error).toBeUndefined();
    expect(listRes.value).toEqual({ limit: 100, offset: 0 });

    const validRate = updateCurrencyRateValidation.body!.validate(
      { usdExchangeRate: 83.512345 },
      updateCurrencyRateValidation.options
    );
    expect(validRate.error).toBeUndefined();

    const tooManyDecimals = updateCurrencyRateValidation.body!.validate(
      { usdExchangeRate: 83.1234567 },
      updateCurrencyRateValidation.options
    );
    expect(tooManyDecimals.error).toBeDefined();

    const nonPositive = updateCurrencyRateValidation.body!.validate(
      { usdExchangeRate: 0 },
      updateCurrencyRateValidation.options
    );
    expect(nonPositive.error).toBeDefined();
  });

  it('normalizes currencyCode and validates payMultiplier up to 4 decimals on location create', () => {
    const { error, value } = createLocationValidation.body!.validate(
      { country: ' India ', payMultiplier: 0.4525, currencyCode: ' inr ' },
      createLocationValidation.options
    );

    expect(error).toBeUndefined();
    expect(value).toEqual({
      country: 'India',
      payMultiplier: 0.4525,
      currencyCode: 'INR',
    });

    const tooManyDecimals = createLocationValidation.body!.validate(
      { country: 'India', payMultiplier: 0.45251, currencyCode: 'INR' },
      createLocationValidation.options
    );
    expect(tooManyDecimals.error).toBeDefined();
  });

  it('rejects unknown fields and empty PATCH body on locations', () => {
    const unknownRes = createLocationValidation.body!.validate(
      { country: 'India', payMultiplier: 0.45, currencyCode: 'INR', extra: true },
      createLocationValidation.options
    );
    expect(unknownRes.error).toBeDefined();

    const emptyUpdate = updateLocationValidation.body!.validate(
      {},
      updateLocationValidation.options
    );
    expect(emptyUpdate.error).toBeDefined();
  });

  it('validates location list query and rejects invalid UUID params', () => {
    const listRes = listLocationsValidation.query!.validate(
      { search: '  INR  ' },
      listLocationsValidation.options
    );
    expect(listRes.error).toBeUndefined();
    expect(listRes.value).toEqual({ search: 'INR', limit: 100, offset: 0 });

    const idRes = locationIdValidation.params!.validate(
      { id: 'bad-id' },
      locationIdValidation.options
    );
    expect(idRes.error).toBeDefined();
  });
});
