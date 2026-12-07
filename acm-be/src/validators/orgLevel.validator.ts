import Joi from 'joi';
import { idParamSchema } from './common.validator';
import { ValidationSchemas } from './validation.middleware';

const STRICT_OPTIONS: Joi.ValidationOptions = {
  stripUnknown: false,
  allowUnknown: false,
};

const codeSchema = Joi.string().trim().uppercase().min(1).max(20).messages({
  'string.base': 'Org level code must be a string',
  'string.empty': 'Org level code is required',
  'string.min': 'Org level code must be at least 1 character',
  'string.max': 'Org level code must be at most 20 characters',
  'any.required': 'Org level code is required',
});

const nameSchema = Joi.string().trim().min(1).max(100).messages({
  'string.base': 'Org level name must be a string',
  'string.empty': 'Org level name is required',
  'string.min': 'Org level name must be at least 1 character',
  'string.max': 'Org level name must be at most 100 characters',
  'any.required': 'Org level name is required',
});

const rankOrderSchema = Joi.number().integer().min(1).messages({
  'number.base': 'Rank order must be a positive integer',
  'number.integer': 'Rank order must be a whole number',
  'number.min': 'Rank order must be at least 1',
  'any.required': 'Rank order is required',
});

export const listOrgLevelsValidation: ValidationSchemas = {
  query: Joi.object({
    search: Joi.string().trim().allow('').max(100).optional(),
    limit: Joi.number().integer().min(1).max(100).default(100),
    offset: Joi.number().integer().min(0).default(0),
  }),
  options: STRICT_OPTIONS,
};

export const orgLevelIdValidation: ValidationSchemas = {
  params: idParamSchema,
  options: STRICT_OPTIONS,
};

export const createOrgLevelValidation: ValidationSchemas = {
  body: Joi.object({
    code: codeSchema.required(),
    name: nameSchema.required(),
    rankOrder: rankOrderSchema.required(),
  }),
  options: STRICT_OPTIONS,
};

export const updateOrgLevelValidation: ValidationSchemas = {
  params: idParamSchema,
  body: Joi.object({
    code: codeSchema.optional(),
    name: nameSchema.optional(),
    rankOrder: rankOrderSchema.optional(),
  })
    .min(1)
    .messages({
      'object.min': 'At least one field must be provided to update an org level',
    }),
  options: STRICT_OPTIONS,
};
