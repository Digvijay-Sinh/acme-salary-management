import Joi from 'joi';
import { idParamSchema } from './common.validator';
import { ValidationSchemas } from './validation.middleware';

const STRICT_OPTIONS: Joi.ValidationOptions = {
  stripUnknown: false,
  allowUnknown: false,
};

const codeSchema = Joi.string().trim().uppercase().min(1).max(30).messages({
  'string.base': 'Job group code must be a string',
  'string.empty': 'Job group code is required',
  'string.min': 'Job group code must be at least 1 character',
  'string.max': 'Job group code must be at most 30 characters',
  'any.required': 'Job group code is required',
});

const nameSchema = Joi.string().trim().min(1).max(120).messages({
  'string.base': 'Job group name must be a string',
  'string.empty': 'Job group name is required',
  'string.min': 'Job group name must be at least 1 character',
  'string.max': 'Job group name must be at most 120 characters',
  'any.required': 'Job group name is required',
});

const descriptionSchema = Joi.string().trim().allow('', null).max(2000).messages({
  'string.base': 'Job group description must be a string',
  'string.max': 'Job group description must be at most 2000 characters',
});

export const listJobGroupsValidation: ValidationSchemas = {
  query: Joi.object({
    search: Joi.string().trim().allow('').max(120).optional(),
    limit: Joi.number().integer().min(1).max(100).default(100),
    offset: Joi.number().integer().min(0).default(0),
  }),
  options: STRICT_OPTIONS,
};

export const jobGroupIdValidation: ValidationSchemas = {
  params: idParamSchema,
  options: STRICT_OPTIONS,
};

export const createJobGroupValidation: ValidationSchemas = {
  body: Joi.object({
    code: codeSchema.required(),
    name: nameSchema.required(),
    description: descriptionSchema.optional(),
  }),
  options: STRICT_OPTIONS,
};

export const updateJobGroupValidation: ValidationSchemas = {
  params: idParamSchema,
  body: Joi.object({
    code: codeSchema.optional(),
    name: nameSchema.optional(),
    description: descriptionSchema.optional(),
  })
    .min(1)
    .messages({
      'object.min': 'At least one field must be provided to update a job group',
    }),
  options: STRICT_OPTIONS,
};
