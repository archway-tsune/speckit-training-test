import { describe, it, expect } from 'vitest';
import { validateNoBareToThrow } from '../../../../scripts/red-lint-rules';

describe('validateNoBareToThrow', () => {
  it('引数なし toThrow() を検出する', () => {
    const content = `it('should throw', () => {
  expect(() => fn()).toThrow();
});`;
    const errors = validateNoBareToThrow(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('toThrow()');
  });

  it('.not.toThrow() は検出しない', () => {
    const content = `it('should not throw', async () => {
  await expect(fn()).resolves.not.toThrow();
});`;
    const errors = validateNoBareToThrow(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(0);
  });

  it('toThrow(SpecificError) は検出しない', () => {
    const content = `it('should throw', () => {
  expect(() => fn()).toThrow(ValidationError);
});`;
    const errors = validateNoBareToThrow(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(0);
  });
});
