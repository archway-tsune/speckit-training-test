import { describe, it, expect } from 'vitest';
import { validateNoUnimplementedName } from '../../../../scripts/red-lint-rules';

describe('validateNoUnimplementedName', () => {
  it('テスト名に「未実装」を含む場合はエラーを返す', () => {
    const content = `it('未実装のテスト', () => {
  expect(true).toBe(true);
});`;
    const errors = validateNoUnimplementedName(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('未実装');
  });

  it('test() でも検出する', () => {
    const content = `test('未実装の機能', () => {
  expect(true).toBe(true);
});`;
    const errors = validateNoUnimplementedName(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(1);
  });

  it('テスト名に「未実装」を含まない場合はエラーなし', () => {
    const content = `it('商品一覧を取得できる', () => {
  expect(true).toBe(true);
});`;
    const errors = validateNoUnimplementedName(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(0);
  });
});
