import Joi from 'joi';
import { ValidationSchemas } from './validation.middleware';

const AUDIT_RECORD_TYPES = [
  'Employee',
  'OrgLevelPayBand',
  'JobGroup',
  'OrgLevel',
  'Location',
  'Department',
  'Currency',
] as const;

const AUDIT_ACTIONS = [
  'CREATE',
  'UPDATE',
  'DELETE',
  'IMPORT',
  'SALARY_CHANGE',
] as const;

export const listAuditTrailValidation: ValidationSchemas = {
  query: Joi.object({
    search: Joi.string().trim().max(200).allow('').optional(),
    recordType: Joi.string()
      .valid(...AUDIT_RECORD_TYPES)
      .optional(),
    action: Joi.string()
      .valid(...AUDIT_ACTIONS)
      .optional(),
    changedBy: Joi.string().uuid().optional(),
    entityId: Joi.string().trim().max(100).optional(),
    from: Joi.date().iso().optional(),
    to: Joi.date().iso().optional(),
    days: Joi.number().integer().valid(7, 30, 90).optional(),
    sortBy: Joi.string().valid('changedAt', 'entity', 'action').default('changedAt'),
    sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
    page: Joi.number().integer().min(1).default(1),
    pageSize: Joi.number().integer().min(1).max(100).default(8),
  }),
};

export const timelineAuditTrailValidation: ValidationSchemas = {
  params: Joi.object({
    recordType: Joi.string()
      .valid(...AUDIT_RECORD_TYPES)
      .required(),
    entityId: Joi.string().trim().min(1).max(100).required(),
  }),
  query: Joi.object({
    sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  }),
};
