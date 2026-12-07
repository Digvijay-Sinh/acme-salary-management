import Joi from 'joi';

export const JOI_OPTIONS: Joi.ValidationOptions = {
  abortEarly: false,
  stripUnknown: true,
  convert: true,
};

export interface FormattedValidationError {
  field: string;
  message: string;
  type: string;
}

export function formatJoiErrors(error: Joi.ValidationError): FormattedValidationError[] {
  return error.details.map((detail) => ({
    field: detail.path.join('.') || detail.context?.key || 'unknown',
    message: detail.message.replace(/["]/g, ''),
    type: detail.type,
  }));
}

export const uuidSchema = Joi.string().uuid({ version: ['uuidv4'] });

export const emailSchema = Joi.string().trim().lowercase().email();

export const idParamSchema = Joi.object({
  id: uuidSchema.required(),
});

export const paginationQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  sortBy: Joi.string().trim().valid('createdAt', 'updatedAt', 'name', 'email').default('createdAt'),
  sortOrder: Joi.string().uppercase().valid('ASC', 'DESC').default('DESC'),
});

export function hasMaxDecimalPlaces(value: number, maxDecimals: number): boolean {
  if (!Number.isFinite(value)) {
    return false;
  }
  const factor = 10 ** maxDecimals;
  return Math.abs(value * factor - Math.round(value * factor)) < 1e-8;
}
