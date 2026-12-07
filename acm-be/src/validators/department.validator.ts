import Joi from 'joi';
import { ValidationSchemas } from './validation.middleware';

const STRICT_OPTIONS: Joi.ValidationOptions = {
  stripUnknown: false,
  allowUnknown: false,
};

export const listDepartmentsValidation: ValidationSchemas = {
  query: Joi.object({
    search: Joi.string().trim().allow('').max(120).optional(),
    limit: Joi.number().integer().min(1).max(100).default(100),
    offset: Joi.number().integer().min(0).default(0),
  }),
  options: STRICT_OPTIONS,
};
