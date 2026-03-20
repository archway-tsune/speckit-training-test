import { describe, it, expect } from 'vitest';
import { validateNoThrowNotImplemented } from '../../../../scripts/red-lint-rules';

describe('validateNoThrowNotImplemented', () => {
  it('toThrow(NotImplementedError) を検出する', () => {
    const content = `it('should work', () => {
  expect(() => fn()).toThrow(NotImplementedError);
});`;
    const errors = validateNoThrowNotImplemented(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('toThrow(NotImplementedError)');
  });

  it('toThrow(/未実装/) を検出する', () => {
    const content = `it('should work', () => {
  expect(() => fn()).toThrow(/未実装/);
});`;
    const errors = validateNoThrowNotImplemented(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('toThrow');
  });

  it('toThrow(SpecificError) は検出しない', () => {
    const content = `it('should throw NotFoundError', () => {
  expect(() => fn()).toThrow(NotFoundError);
});`;
    const errors = validateNoThrowNotImplemented(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(0);
  });
});
