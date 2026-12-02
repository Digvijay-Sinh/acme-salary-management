import Joi from 'joi';
import { emailSchema, idParamSchema, paginationQuerySchema } from './common.validator';
import { ValidationSchemas } from './validation.middleware';

export const createTestSchema: ValidationSchemas = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(120).required(),
    email: emailSchema.required(),
    description: Joi.string().trim().max(1000).allow(null, '').optional(),
    isActive: Joi.boolean().optional(),
  }),
};

export const updateTestSchema: ValidationSchemas = {
  params: idParamSchema,
  body: Joi.object({
    name: Joi.string().trim().min(2).max(120).optional(),
    email: emailSchema.optional(),
    description: Joi.string().trim().max(1000).allow(null, '').optional(),
    isActive: Joi.boolean().optional(),
  }).min(1),
};

export const getTestByIdSchema: ValidationSchemas = {
  params: idParamSchema,
};

export const deleteTestSchema: ValidationSchemas = {
  params: idParamSchema,
};

export const listTestsSchema: ValidationSchemas = {
  query: paginationQuerySchema.keys({
    isActive: Joi.boolean().truthy('true').falsy('false').optional(),
    search: Joi.string().trim().max(100).optional(),
  }),
};
