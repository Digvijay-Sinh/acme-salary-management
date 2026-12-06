import { NextFunction, Request, RequestHandler, Response } from 'express';
import Joi from 'joi';
import { BadRequestError } from '../errors';
import { FormattedValidationError, JOI_OPTIONS, formatJoiErrors } from './common.validator';

export interface ValidationSchemas {
  body?: Joi.Schema;
  params?: Joi.Schema;
  query?: Joi.Schema;
  options?: Joi.ValidationOptions;
}

export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const errors: FormattedValidationError[] = [];
    const joiOptions: Joi.ValidationOptions = schemas.options
      ? { ...JOI_OPTIONS, ...schemas.options }
      : JOI_OPTIONS;

    if (schemas.params) {
      const { value, error } = schemas.params.validate(req.params, joiOptions);
      if (error) {
        errors.push(...formatJoiErrors(error));
      } else {
        req.params = value;
      }
    }

    if (schemas.query) {
      const { value, error } = schemas.query.validate(req.query, joiOptions);
      if (error) {
        errors.push(...formatJoiErrors(error));
      } else {
        // Express 5 defines req.query as a read-only getter on IncomingMessage
        Object.defineProperty(req, 'query', {
          value,
          writable: true,
          enumerable: true,
          configurable: true,
        });
      }
    }

    if (schemas.body) {
      const { value, error } = schemas.body.validate(req.body, joiOptions);
      if (error) {
        errors.push(...formatJoiErrors(error));
      } else {
        req.body = value;
      }
    }

    if (errors.length > 0) {
      next(new BadRequestError('Validation failed', 'VALIDATION_ERROR', errors));
      return;
    }

    next();
  };
}
