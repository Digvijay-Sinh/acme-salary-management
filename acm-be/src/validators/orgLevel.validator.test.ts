import { describe, expect, it } from 'vitest';
import { JOI_OPTIONS } from './common.validator';
import {
  createOrgLevelValidation,
  listOrgLevelsValidation,
  orgLevelIdValidation,
  updateOrgLevelValidation,
} from './orgLevel.validator';

describe('orgLevel.validator', () => {
  describe('createOrgLevelValidation', () => {
    it('trims and uppercases code and trims name', () => {
      const options = { ...JOI_OPTIONS, ...createOrgLevelValidation.options };
      const { value, error } = createOrgLevelValidation.body!.validate(
        { code: ' ic4 ', name: ' Senior Engineer ', rankOrder: 4 },
        options
      );

      expect(error).toBeUndefined();
      expect(value).toEqual({
        code: 'IC4',
        name: 'Senior Engineer',
        rankOrder: 4,
      });
    });

    it('rejects unknown fields', () => {
      const options = { ...JOI_OPTIONS, ...createOrgLevelValidation.options };
      const { error } = createOrgLevelValidation.body!.validate(
        { code: 'IC4', name: 'Senior Engineer', rankOrder: 4, extraField: 'nope' },
        options
      );

      expect(error).toBeDefined();
      expect(error?.details[0]?.type).toBe('object.unknown');
    });

    it('rejects non-positive or non-integer rankOrder', () => {
      const options = { ...JOI_OPTIONS, ...createOrgLevelValidation.options };

      const zeroRes = createOrgLevelValidation.body!.validate(
        { code: 'IC4', name: 'Senior Engineer', rankOrder: 0 },
        options
      );
      expect(zeroRes.error).toBeDefined();

      const floatRes = createOrgLevelValidation.body!.validate(
        { code: 'IC4', name: 'Senior Engineer', rankOrder: 2.5 },
        options
      );
      expect(floatRes.error).toBeDefined();
    });
  });

  describe('updateOrgLevelValidation', () => {
    it('requires at least one field', () => {
      const options = { ...JOI_OPTIONS, ...updateOrgLevelValidation.options };
      const { error } = updateOrgLevelValidation.body!.validate({}, options);
      expect(error).toBeDefined();
      expect(error?.details[0]?.type).toBe('object.min');
    });

    it('accepts partial update and rejects unknown fields', () => {
      const options = { ...JOI_OPTIONS, ...updateOrgLevelValidation.options };
      const valid = updateOrgLevelValidation.body!.validate({ name: ' Staff Engineer ' }, options);
      expect(valid.error).toBeUndefined();
      expect(valid.value).toEqual({ name: 'Staff Engineer' });

      const invalid = updateOrgLevelValidation.body!.validate(
        { name: 'Staff', unknownKey: true },
        options
      );
      expect(invalid.error).toBeDefined();
    });
  });

  describe('listOrgLevelsValidation & orgLevelIdValidation', () => {
    it('rejects unknown query params on list', () => {
      const options = { ...JOI_OPTIONS, ...listOrgLevelsValidation.options };
      const { error } = listOrgLevelsValidation.query!.validate(
        { search: 'IC', extra: '1' },
        options
      );
      expect(error).toBeDefined();
    });

    it('validates UUIDv4 on params', () => {
      const options = { ...JOI_OPTIONS, ...orgLevelIdValidation.options };
      const valid = orgLevelIdValidation.params!.validate(
        { id: '550e8400-e29b-41d4-a716-446655440000' },
        options
      );
      expect(valid.error).toBeUndefined();

      const invalid = orgLevelIdValidation.params!.validate({ id: 'invalid-id' }, options);
      expect(invalid.error).toBeDefined();
    });
  });
});
