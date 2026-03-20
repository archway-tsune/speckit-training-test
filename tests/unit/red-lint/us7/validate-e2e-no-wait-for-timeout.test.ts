import { describe, it, expect, beforeEach } from 'vitest';
import { validateE2eNoWaitForTimeout } from '../../../../scripts/red-lint-rules';

describe('validateE2eNoWaitForTimeout', () => {
  let filePath: string;

  beforeEach(() => {
    filePath = 'tests/e2e/catalog-us1.spec.ts';
  });

  it('page.waitForTimeout() が使用されている場合はエラーを返す', () => {
    const content = `test('example', async ({ page }) => {
  await page.goto('/catalog');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  await expect(page.locator('h1')).toBeVisible({ timeout: 0 });
});`;
    const errors = validateE2eNoWaitForTimeout(content, filePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('E2');
    expect(errors[0]).toContain('waitForTimeout');
  });

  it('waitForTimeout がない場合はエラーなし', () => {
    const content = `test('example', async ({ page }) => {
  await page.goto('/catalog');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('h1')).toBeVisible({ timeout: 0 });
});`;
    const errors = validateE2eNoWaitForTimeout(content, filePath);
    expect(errors).toHaveLength(0);
  });

  it('unit テストファイルには適用しない', () => {
    const content = `test('example', async () => {
  await page.waitForTimeout(1000);
});`;
    const errors = validateE2eNoWaitForTimeout(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(0);
  });
});
