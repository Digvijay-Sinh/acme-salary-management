import Joi from 'joi';
import { hasMaxDecimalPlaces, idParamSchema } from './common.validator';
import { ValidationSchemas } from './validation.middleware';

const STRICT_OPTIONS: Joi.ValidationOptions = {
  stripUnknown: false,
  allowUnknown: false,
};

const countrySchema = Joi.string().trim().min(1).max(100).messages({
  'string.base': 'Country must be a string',
  'string.empty': 'Country is required',
  'string.min': 'Country must be at least 1 character',
  'string.max': 'Country must be at most 100 characters',
  'any.required': 'Country is required',
});

const payMultiplierSchema = Joi.number()
  .positive()
  .max(99.9999)
  .custom((value: number, helpers) => {
    if (!hasMaxDecimalPlaces(value, 4)) {
      return helpers.error('number.precision');
    }
    return value;
  })
  .messages({
    'number.base': 'Pay multiplier must be a number',
    'number.positive': 'Pay multiplier must be greater than 0',
    'number.max': 'Pay multiplier must be at most 99.9999',
    'number.precision': 'Pay multiplier can have at most 4 decimal places',
    'any.required': 'Pay multiplier is required',
  });

const currencyCodeSchema = Joi.string()
  .trim()
  .uppercase()
  .length(3)
  .pattern(/^[A-Z]{3}$/)
  .messages({
    'string.base': 'Currency code must be a string',
    'string.empty': 'Currency code is required',
    'string.length': 'Currency code must be a 3-letter ISO code',
    'string.pattern.base': 'Currency code must consist of 3 letters',
    'any.required': 'Currency code is required',
  });

export const listLocationsValidation: ValidationSchemas = {
  query: Joi.object({
    search: Joi.string().trim().allow('').max(100).optional(),
    limit: Joi.number().integer().min(1).max(100).default(100),
    offset: Joi.number().integer().min(0).default(0),
  }),
  options: STRICT_OPTIONS,
};

export const locationIdValidation: ValidationSchemas = {
  params: idParamSchema,
  options: STRICT_OPTIONS,
};

export const createLocationValidation: ValidationSchemas = {
  body: Joi.object({
    country: countrySchema.required(),
    payMultiplier: payMultiplierSchema.required(),
    currencyCode: currencyCodeSchema.required(),
  }),
  options: STRICT_OPTIONS,
};

export const updateLocationValidation: ValidationSchemas = {
  params: idParamSchema,
  body: Joi.object({
    country: countrySchema.optional(),
    payMultiplier: payMultiplierSchema.optional(),
    currencyCode: currencyCodeSchema.optional(),
  })
    .min(1)
    .messages({
      'object.min': 'At least one field must be provided to update a location',
    }),
  options: STRICT_OPTIONS,
};
