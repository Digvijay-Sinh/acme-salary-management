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

function isValidIsoDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

const dateOnlySchema = Joi.string()
  .trim()
  .allow('', null)
  .custom((value: string | null, helpers) => {
    if (!value) {
      return value;
    }
    if (!isValidIsoDateOnly(value)) {
      return helpers.error('date.format');
    }
    return value;
  })
  .messages({
    'date.format': 'Start date must be a valid YYYY-MM-DD date',
  });

const currencyCodeSchema = Joi.string()
  .trim()
  .uppercase()
  .length(3)
  .pattern(/^[A-Z]{3}$/)
  .messages({
    'string.base': 'Currency code must be a string',
    'string.length': 'Currency code must be a 3-letter ISO code',
    'string.pattern.base': 'Currency code must be a 3-letter ISO code',
    'any.required': 'Currency code is required',
  });

const BASE_EMPLOYEE_FIELDS = {
  employeeCode: Joi.string().trim().min(1).max(50).messages({
    'string.empty': 'Employee ID is required',
    'string.max': 'Employee ID must be 50 characters or fewer',
    'any.required': 'Employee ID is required',
  }),
  fullName: Joi.string().trim().min(1).max(150).messages({
    'string.empty': 'Full name is required',
    'string.max': 'Full name must be 150 characters or fewer',
    'any.required': 'Full name is required',
  }),
  email: Joi.string().trim().lowercase().email().max(255).allow('', null).messages({
    'string.email': 'Work email must be a valid email address',
    'string.max': 'Work email must be 255 characters or fewer',
  }),
  jobTitle: Joi.string().trim().max(150).allow('', null).messages({
    'string.max': 'Job title must be 150 characters or fewer',
  }),
  departmentId: uuidSchema.messages({
    'string.guid': 'Department ID must be a valid UUID',
    'any.required': 'Department is required',
  }),
  orgLevelId: uuidSchema.messages({
    'string.guid': 'Org level ID must be a valid UUID',
    'any.required': 'Org level is required',
  }),
  jobGroupId: uuidSchema.messages({
    'string.guid': 'Job group ID must be a valid UUID',
    'any.required': 'Job group is required',
  }),
  locationId: uuidSchema.messages({
    'string.guid': 'Location ID must be a valid UUID',
    'any.required': 'Location is required',
  }),
  joinedAt: dateOnlySchema,
  currencyCode: currencyCodeSchema,
  basePay: payAmountSchema('Base salary'),
  bonus: payAmountSchema('Annual bonus'),
  allowances: payAmountSchema('Allowances'),
};

const LIST_QUERY_FIELDS = {
  search: Joi.string().trim().max(150).allow('').optional(),
  country: Joi.string().trim().max(150).allow('').optional(),
  department: Joi.string().trim().max(150).allow('').optional(),
  level: Joi.string().trim().max(100).allow('').optional(),
  band: Joi.string()
    .trim()
    .uppercase()
    .valid('BELOW', 'WITHIN', 'ABOVE', '')
    .optional(),
  status: Joi.string()
    .trim()
    .uppercase()
    .valid('ACTIVE', 'LEFT', 'ALL', '')
    .default('ACTIVE'),
  sortBy: Joi.string()
    .trim()
    .valid('name', 'employeeCode', 'salary', 'level', 'joinedAt', 'createdAt')
    .default('createdAt'),
  sortOrder: Joi.string().trim().lowercase().valid('asc', 'desc').optional(),
};

export const listEmployeesValidation: ValidationSchemas = {
  query: Joi.object({
    ...LIST_QUERY_FIELDS,
    page: Joi.number().integer().min(1).default(1),
    pageSize: Joi.number().integer().min(1).max(100).default(25),
  }),
  options: STRICT_OPTIONS,
};

export const exportEmployeesValidation: ValidationSchemas = {
  query: Joi.object({
    ...LIST_QUERY_FIELDS,
    scope: Joi.string().trim().lowercase().valid('all', 'filtered').default('filtered'),
    page: Joi.number().integer().min(1).optional(),
    pageSize: Joi.number().integer().min(1).max(100).optional(),
  }),
  options: STRICT_OPTIONS,
};

export const employeeIdValidation: ValidationSchemas = {
  params: idParamSchema,
  options: STRICT_OPTIONS,
};

export const createEmployeeValidation: ValidationSchemas = {
  body: Joi.object({
    employeeCode: BASE_EMPLOYEE_FIELDS.employeeCode.required(),
    fullName: BASE_EMPLOYEE_FIELDS.fullName.required(),
    email: BASE_EMPLOYEE_FIELDS.email.optional(),
    jobTitle: BASE_EMPLOYEE_FIELDS.jobTitle.optional(),
    departmentId: BASE_EMPLOYEE_FIELDS.departmentId.required(),
    orgLevelId: BASE_EMPLOYEE_FIELDS.orgLevelId.required(),
    jobGroupId: BASE_EMPLOYEE_FIELDS.jobGroupId.required(),
    locationId: BASE_EMPLOYEE_FIELDS.locationId.required(),
    joinedAt: BASE_EMPLOYEE_FIELDS.joinedAt.optional(),
    currencyCode: BASE_EMPLOYEE_FIELDS.currencyCode.required(),
    basePay: BASE_EMPLOYEE_FIELDS.basePay.required(),
    bonus: BASE_EMPLOYEE_FIELDS.bonus.default(0),
    allowances: BASE_EMPLOYEE_FIELDS.allowances.default(0),
  }),
  options: STRICT_OPTIONS,
};

export const updateEmployeeValidation: ValidationSchemas = {
  params: idParamSchema,
  body: Joi.object({
    employeeCode: BASE_EMPLOYEE_FIELDS.employeeCode.optional(),
    fullName: BASE_EMPLOYEE_FIELDS.fullName.optional(),
    email: BASE_EMPLOYEE_FIELDS.email.optional(),
    jobTitle: BASE_EMPLOYEE_FIELDS.jobTitle.optional(),
    departmentId: BASE_EMPLOYEE_FIELDS.departmentId.optional(),
    orgLevelId: BASE_EMPLOYEE_FIELDS.orgLevelId.optional(),
    jobGroupId: BASE_EMPLOYEE_FIELDS.jobGroupId.optional(),
    locationId: BASE_EMPLOYEE_FIELDS.locationId.optional(),
    joinedAt: BASE_EMPLOYEE_FIELDS.joinedAt.optional(),
    currencyCode: BASE_EMPLOYEE_FIELDS.currencyCode.optional(),
    basePay: BASE_EMPLOYEE_FIELDS.basePay.optional(),
    bonus: BASE_EMPLOYEE_FIELDS.bonus.optional(),
    allowances: BASE_EMPLOYEE_FIELDS.allowances.optional(),
  })
    .min(1)
    .messages({
      'object.min': 'At least one field must be provided to update an employee',
    }),
  options: STRICT_OPTIONS,
};
