import Joi from 'joi';
import { hasMaxDecimalPlaces, idParamSchema, uuidSchema } from './common.validator';
import { ValidationSchemas } from './validation.middleware';

const STRICT_OPTIONS: Joi.ValidationOptions = {
  stripUnknown: false,
  allowUnknown: false,
};

function payAmountSchema(label: string) {
  return Joi.number()
    .min(0)
    .max(999999999999.99)
    .custom((value: number, helpers) => {
      if (!hasMaxDecimalPlaces(value, 2)) {
        return helpers.error('number.precision');
      }
      return value;
    })
    .messages({
      'number.base': `${label} must be a number`,
      'number.min': `${label} must be 0 or greater`,
      'number.max': `${label} exceeds the maximum allowed amount`,
      'number.precision': `${label} can have at most 2 decimal places`,
      'any.required': `${label} is required`,
    });
}

export const listPayBandsValidation: ValidationSchemas = {
  query: Joi.object({
    search: Joi.string().trim().allow('').max(100).optional(),
    orgLevelId: uuidSchema.optional().messages({
      'string.guid': 'orgLevelId must be a valid UUID',
    }),
    jobGroupId: uuidSchema.optional().messages({
      'string.guid': 'jobGroupId must be a valid UUID',
    }),
    limit: Joi.number().integer().min(1).max(100).default(100),
    offset: Joi.number().integer().min(0).default(0),
  }),
  options: STRICT_OPTIONS,
};

export const payBandIdValidation: ValidationSchemas = {
  params: idParamSchema,
  options: STRICT_OPTIONS,
};

export const createPayBandValidation: ValidationSchemas = {
  body: Joi.object({
    orgLevelId: uuidSchema.required().messages({
      'string.guid': 'Org level ID must be a valid UUID',
      'any.required': 'Org level is required',
    }),
    jobGroupId: uuidSchema.required().messages({
      'string.guid': 'Job group ID must be a valid UUID',
      'any.required': 'Job group is required',
    }),
    minBasePayUsd: payAmountSchema('Minimum base pay').required(),
    midBasePayUsd: payAmountSchema('Midpoint base pay').required(),
    maxBasePayUsd: payAmountSchema('Maximum base pay').required(),
  })
    .custom((value, helpers) => {
      if (
        value.minBasePayUsd > value.midBasePayUsd ||
        value.midBasePayUsd > value.maxBasePayUsd
      ) {
        return helpers.message({
          custom: 'Pay band range must satisfy 0 <= minimum <= midpoint <= maximum',
        });
      }
      return value;
    }),
  options: STRICT_OPTIONS,
};

export const updatePayBandValidation: ValidationSchemas = {
  params: idParamSchema,
  body: Joi.object({
    minBasePayUsd: payAmountSchema('Minimum base pay').optional(),
    midBasePayUsd: payAmountSchema('Midpoint base pay').optional(),
    maxBasePayUsd: payAmountSchema('Maximum base pay').optional(),
  })
    .min(1)
    .messages({
      'object.min': 'At least one field must be provided to update a pay band',
    }),
  options: STRICT_OPTIONS,
};
