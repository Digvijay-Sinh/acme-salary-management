import { describe, it, expect } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
  it('merges class names and ignores falsy values', () => {
    expect(cn('px-4', false && 'hidden', undefined, 'py-2')).toBe('px-4 py-2');
  });
});
