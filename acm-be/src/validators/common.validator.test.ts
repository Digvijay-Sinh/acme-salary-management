import { describe, it, expect } from 'vitest';
import {
  JOI_OPTIONS,
  paginationQuerySchema,
  idParamSchema,
  emailSchema,
  formatJoiErrors,
} from './common.validator';

describe('common.validator', () => {
  describe('paginationQuerySchema', () => {
    it('applies default values when query is empty', () => {
      const { value, error } = paginationQuerySchema.validate({}, JOI_OPTIONS);
      expect(error).toBeUndefined();
      expect(value).toEqual({
        page: 1,
        limit: 10,
        sortBy: 'createdAt',
        sortOrder: 'DESC',
      });
    });

    it('rejects limit above 100 and page below 1', () => {
      const { error } = paginationQuerySchema.validate(
        { page: 0, limit: 101 },
        JOI_OPTIONS
      );
      expect(error).toBeDefined();
      const formatted = formatJoiErrors(error!);
      expect(formatted.map((e) => e.field)).toEqual(['page', 'limit']);
    });
  });

  describe('idParamSchema', () => {
    it('accepts a valid v4 UUID', () => {
      const { error } = idParamSchema.validate(
        { id: '550e8400-e29b-41d4-a716-446655440000' },
        JOI_OPTIONS
      );
      expect(error).toBeUndefined();
    });

    it('rejects a non-UUID id', () => {
      const { error } = idParamSchema.validate({ id: 'not-a-uuid' }, JOI_OPTIONS);
      expect(error).toBeDefined();
    });
  });

  describe('emailSchema', () => {
    it('trims and lowercases valid emails', () => {
      const { value, error } = emailSchema.validate('  HR.Manager@ACME.com ', JOI_OPTIONS);
      expect(error).toBeUndefined();
      expect(value).toBe('hr.manager@acme.com');
    });
  });
});
