import { describe, it, expect } from 'vitest';
import {
  validateNoThrowNotImplemented,
  validateNoBareToThrow,
  validateNoUnimplementedName,
  validateNoTodoSkip,
} from '../../../../scripts/red-lint-rules';

describe('コメント行の禁止パターンは検出しない', () => {
  const commentContent = `// toThrow(NotImplementedError) は禁止
// toThrow() も引数なしは禁止
// it.todo() は使わない
// it.skip() も使わない
/* 未実装のテストは書かない */
it('valid test', () => {
  expect(true).toBe(true);
});`;
  const filePath = 'tests/unit/catalog/us1/test.ts';

  it('コメント内の toThrow(NotImplementedError) は検出しない', () => {
    const errors = validateNoThrowNotImplemented(commentContent, filePath);
    expect(errors).toHaveLength(0);
  });

  it('コメント内の toThrow() は検出しない', () => {
    const errors = validateNoBareToThrow(commentContent, filePath);
    expect(errors).toHaveLength(0);
  });

  it('コメント内の未実装は検出しない', () => {
    const errors = validateNoUnimplementedName(commentContent, filePath);
    expect(errors).toHaveLength(0);
  });

  it('コメント内の it.todo/skip は検出しない', () => {
    const errors = validateNoTodoSkip(commentContent, filePath);
    expect(errors).toHaveLength(0);
  });
});
