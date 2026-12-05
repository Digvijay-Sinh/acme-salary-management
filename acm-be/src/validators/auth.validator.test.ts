import { describe, expect, it } from 'vitest';
import { loginValidation } from './auth.validator';
import { JOI_OPTIONS } from './common.validator';

describe('auth.validator', () => {
  const schema = loginValidation.body!;

  it('accepts valid credentials and trims email', () => {
    const { value, error } = schema.validate(
      { email: '  maya.lin@acme.com  ', password: 'secret' },
      JOI_OPTIONS
    );

    expect(error).toBeUndefined();
    expect(value).toEqual({ email: 'maya.lin@acme.com', password: 'secret' });
  });

  it('rejects invalid email format', () => {
    const { error } = schema.validate(
      { email: 'not-an-email', password: 'secret' },
      JOI_OPTIONS
    );

    expect(error).toBeDefined();
    expect(error!.details[0].message).toBe('Please enter a valid work email address');
  });

  it('rejects empty or missing password', () => {
    const { error } = schema.validate({ email: 'maya.lin@acme.com', password: '' }, JOI_OPTIONS);

    expect(error).toBeDefined();
    expect(error!.details[0].message).toBe('Password is required');
  });
});
