import { describe, it, expect, beforeEach } from 'vitest';
import { validateNoConditionalAssertion } from '../../../../scripts/red-lint-rules';

describe('validateNoConditionalAssertion', () => {
  let filePath: string;

  beforeEach(() => {
    filePath = 'tests/unit/catalog/us1/test.ts';
  });

  it('if ブロック内の expect を検出する', () => {
    const content = `describe('test', () => {
  it('should work', () => {
    const result = doSomething();
    if (result.success) {
      expect(result.data).toBeDefined();
    }
  });
});`;
    const errors = validateNoConditionalAssertion(content, filePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('P7');
    expect(errors[0]).toContain('expect');
  });

  it('if ブロック外の expect はエラーにならない', () => {
    const content = `describe('test', () => {
  it('should work', () => {
    const result = doSomething();
    expect(result.success).toBe(true);
    expect(result.data).toBeDefined();
  });
});`;
    const errors = validateNoConditionalAssertion(content, filePath);
    expect(errors).toHaveLength(0);
  });

  it('コメント内の if-expect パターンは検出しない', () => {
    const content = `describe('test', () => {
  it('should work', () => {
    // if (result) { expect(result).toBe(true); }
    expect(true).toBe(true);
  });
});`;
    const errors = validateNoConditionalAssertion(content, filePath);
    expect(errors).toHaveLength(0);
  });

  it('複数の条件付きアサーションを検出する', () => {
    const content = `describe('test', () => {
  it('should work', () => {
    if (a) {
      expect(a).toBe(true);
    }
    if (b) {
      expect(b).toBe(true);
    }
  });
});`;
    const errors = validateNoConditionalAssertion(content, filePath);
    expect(errors).toHaveLength(2);
  });
});
