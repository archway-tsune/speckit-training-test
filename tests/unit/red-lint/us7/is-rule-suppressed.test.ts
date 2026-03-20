import { describe, it, expect } from 'vitest';
import { isRuleSuppressed } from '../../../../scripts/red-lint-rules';

describe('isRuleSuppressed', () => {
  it('直前行に red-lint-disable <ruleId> があれば true', () => {
    const lines = [
      '  // red-lint-disable E1 — SPA 中間状態のため',
      '  await page.goto("/logout");',
    ];
    expect(isRuleSuppressed(lines, 1, 'E1')).toBe(true);
  });

  it('直前行に異なる ruleId がある場合は false', () => {
    const lines = [
      '  // red-lint-disable E2',
      '  await page.goto("/logout");',
    ];
    expect(isRuleSuppressed(lines, 1, 'E1')).toBe(false);
  });

  it('直前行がコメントでない場合は false', () => {
    const lines = [
      '  await page.waitForLoadState("networkidle");',
      '  await page.goto("/catalog");',
    ];
    expect(isRuleSuppressed(lines, 1, 'E1')).toBe(false);
  });

  it('空行を挟んでも直前のコメントを検出する', () => {
    const lines = [
      '  // red-lint-disable E1',
      '',
      '  await page.goto("/logout");',
    ];
    expect(isRuleSuppressed(lines, 2, 'E1')).toBe(true);
  });

  it('先頭行（index 0）の場合は false', () => {
    const lines = ['  await page.goto("/logout");'];
    expect(isRuleSuppressed(lines, 0, 'E1')).toBe(false);
  });
});
