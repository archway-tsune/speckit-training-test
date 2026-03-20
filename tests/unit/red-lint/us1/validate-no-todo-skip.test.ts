import { describe, it, expect } from 'vitest';
import { validateNoTodoSkip } from '../../../../scripts/red-lint-rules';

describe('validateNoTodoSkip', () => {
  it('it.todo() を検出する', () => {
    const content = `it.todo('future test');`;
    const errors = validateNoTodoSkip(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('todo');
  });

  it('it.skip() を検出する', () => {
    const content = `it.skip('skipped test', () => {});`;
    const errors = validateNoTodoSkip(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('skip');
  });

  it('test.skip() を検出する', () => {
    const content = `test.skip('skipped test', () => {});`;
    const errors = validateNoTodoSkip(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(1);
  });

  it('describe.skip() を検出する', () => {
    const content = `describe.skip('skipped suite', () => {});`;
    const errors = validateNoTodoSkip(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(1);
  });

  it('describe.todo() を検出する', () => {
    const content = `describe.todo('future suite');`;
    const errors = validateNoTodoSkip(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(1);
  });

  it('通常の it/test/describe は検出しない', () => {
    const content = `describe('suite', () => {
  it('test', () => { expect(true).toBe(true); });
  test('another', () => { expect(1).toBe(1); });
});`;
    const errors = validateNoTodoSkip(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(0);
  });
});
