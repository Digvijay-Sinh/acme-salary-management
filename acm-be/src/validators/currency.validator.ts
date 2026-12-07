import Joi from 'joi';
import { hasMaxDecimalPlaces } from './common.validator';
import { ValidationSchemas } from './validation.middleware';

const STRICT_OPTIONS: Joi.ValidationOptions = {
  stripUnknown: false,
  allowUnknown: false,
};

const currencyCodeParamSchema = Joi.object({
  code: Joi.string()
    .trim()
    .uppercase()
    .length(3)
    .pattern(/^[A-Z]{3}$/)
    .required()
    .messages({
      'string.base': 'Currency code must be a string',
      'string.length': 'Currency code must be a 3-letter ISO code',
      'string.pattern.base': 'Currency code must consist of 3 letters',
      'any.required': 'Currency code is required',
    }),
});

export const listCurrenciesValidation: ValidationSchemas = {
  query: Joi.object({
    limit: Joi.number().integer().min(1).max(100).default(100),
    offset: Joi.number().integer().min(0).default(0),
  }),
  options: STRICT_OPTIONS,
};

export const updateCurrencyRateValidation: ValidationSchemas = {
  params: currencyCodeParamSchema,
  body: Joi.object({
    usdExchangeRate: Joi.number()
      .positive()
      .max(999999.999999)
      .custom((value: number, helpers) => {
        if (!hasMaxDecimalPlaces(value, 6)) {
          return helpers.error('number.precision');
        }
        return value;
      })
      .required()
      .messages({
        'number.base': 'USD exchange rate must be a number',
        'number.positive': 'USD exchange rate must be greater than 0',
        'number.max': 'USD exchange rate must be at most 999999.999999',
        'number.precision': 'USD exchange rate can have at most 6 decimal places',
        'any.required': 'USD exchange rate is required',
      }),
  }),
  options: STRICT_OPTIONS,
};
