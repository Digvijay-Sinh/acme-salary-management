import Joi from 'joi';
import { ValidationSchemas } from './validation.middleware';

export const loginValidation: ValidationSchemas = {
  body: Joi.object({
    email: Joi.string().trim().email().required().messages({
      'string.email': 'Please enter a valid work email address',
      'string.empty': 'Work email is required',
      'any.required': 'Work email is required',
    }),
    password: Joi.string().min(1).required().messages({
      'string.empty': 'Password is required',
      'any.required': 'Password is required',
    }),
  }),
};
