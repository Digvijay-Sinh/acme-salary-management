import { describe, expect, it } from 'vitest';
import { JOI_OPTIONS } from './common.validator';
import { getDashboardValidation } from './dashboard.validator';

describe('dashboard.validator', () => {
  const schema = getDashboardValidation.query!;

  it('accepts empty query and trims optional filter parameters', () => {
    const empty = schema.validate({}, JOI_OPTIONS);
    expect(empty.error).toBeUndefined();
    expect(empty.value).toEqual({});

    const populated = schema.validate(
      { country: '  India  ', department: ' ENG ', orgLevel: ' P3 ' },
      JOI_OPTIONS
    );
    expect(populated.error).toBeUndefined();
    expect(populated.value).toEqual({
      country: 'India',
      department: 'ENG',
      orgLevel: 'P3',
    });
  });

  it('allows empty string filters and strips unknown query parameters', () => {
    const { value, error } = schema.validate(
      { country: '', department: '', orgLevel: '', extra: 'ignored' },
      JOI_OPTIONS
    );

    expect(error).toBeUndefined();
    expect(value).toEqual({ country: '', department: '', orgLevel: '' });
  });

  it('rejects filter values exceeding 120 characters', () => {
    const tooLong = 'x'.repeat(121);

    for (const field of ['country', 'department', 'orgLevel'] as const) {
      const { error } = schema.validate({ [field]: tooLong }, JOI_OPTIONS);
      expect(error).toBeDefined();
    }
  });
});
