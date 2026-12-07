import { describe, expect, it } from 'vitest';
import {
  createJobGroupValidation,
  jobGroupIdValidation,
  listJobGroupsValidation,
  updateJobGroupValidation,
} from './jobGroup.validator';

describe('jobGroup.validator', () => {
  it('normalizes code to uppercase and trims fields on create', () => {
    const { error, value } = createJobGroupValidation.body!.validate(
      { code: ' eng ', name: ' Engineering ', description: ' Software engineering roles ' },
      createJobGroupValidation.options
    );

    expect(error).toBeUndefined();
    expect(value).toEqual({
      code: 'ENG',
      name: 'Engineering',
      description: 'Software engineering roles',
    });
  });

  it('rejects unknown fields on create and update', () => {
    const createResult = createJobGroupValidation.body!.validate(
      { code: 'ENG', name: 'Engineering', extraField: true },
      createJobGroupValidation.options
    );
    expect(createResult.error).toBeDefined();

    const updateResult = updateJobGroupValidation.body!.validate(
      { name: 'Engineering', unknownKey: 123 },
      updateJobGroupValidation.options
    );
    expect(updateResult.error).toBeDefined();
  });

  it('requires at least one field on update', () => {
    const { error } = updateJobGroupValidation.body!.validate(
      {},
      updateJobGroupValidation.options
    );

    expect(error).toBeDefined();
    expect(error?.details[0]?.message).toContain('At least one field');
  });

  it('validates list query defaults and rejects invalid UUID params', () => {
    const queryResult = listJobGroupsValidation.query!.validate(
      { search: '  eng  ' },
      listJobGroupsValidation.options
    );
    expect(queryResult.error).toBeUndefined();
    expect(queryResult.value).toEqual({ search: 'eng', limit: 100, offset: 0 });

    const paramResult = jobGroupIdValidation.params!.validate(
      { id: 'not-a-uuid' },
      jobGroupIdValidation.options
    );
    expect(paramResult.error).toBeDefined();
  });
});
