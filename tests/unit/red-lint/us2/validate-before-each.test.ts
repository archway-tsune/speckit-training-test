import { describe, it, expect } from 'vitest';
import { validateBeforeEach } from '../../../../scripts/red-lint-rules';

describe('validateBeforeEach', () => {
  it('beforeEach がない場合はエラーを返す', () => {
    const content = `describe('test', () => {
  it('should work', () => { expect(true).toBe(true); });
});`;
    const errors = validateBeforeEach(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('beforeEach');
  });

  it('beforeEach がある場合はエラーなし', () => {
    const content = `describe('test', () => {
  beforeEach(() => { /* setup */ });
  it('should work', () => { expect(true).toBe(true); });
});`;
    const errors = validateBeforeEach(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(0);
  });

  it('E2E テストファイルは対象外', () => {
    const content = `describe('test', () => {
  it('should work', () => { expect(true).toBe(true); });
});`;
    const errors = validateBeforeEach(content, 'tests/e2e/catalog-us1.spec.ts');
    expect(errors).toHaveLength(0);
  });

  it('it.each のみのファイルは対象外', () => {
    const content = `describe('constants', () => {
  it.each(['a', 'b', 'c'])('should have %s', (val) => {
    expect(val).toBeDefined();
  });
});`;
    const errors = validateBeforeEach(content, 'tests/unit/orders/us1/constants.test.ts');
    expect(errors).toHaveLength(0);
  });
});
