import Joi from 'joi';
import { ValidationSchemas } from './validation.middleware';

export const getDashboardValidation: ValidationSchemas = {
  query: Joi.object({
    country: Joi.string().trim().max(120).allow('').optional(),
    department: Joi.string().trim().max(120).allow('').optional(),
    orgLevel: Joi.string().trim().max(120).allow('').optional(),
  }),
};
