import { describe, it, expect, beforeEach } from 'vitest';
import { validateE2eGotoNetworkidle } from '../../../../scripts/red-lint-rules';

describe('validateE2eGotoNetworkidle', () => {
  let filePath: string;

  beforeEach(() => {
    filePath = 'tests/e2e/catalog-us1.spec.ts';
  });

  it('page.goto() の直後に waitForLoadState がない場合はエラーを返す', () => {
    const content = `test('example', async ({ page }) => {
  await page.goto('/catalog');
  await expect(page.locator('h1')).toBeVisible({ timeout: 0 });
});`;
    const errors = validateE2eGotoNetworkidle(content, filePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('E1');
    expect(errors[0]).toContain('waitForLoadState');
  });

  it('page.goto() の直後に waitForLoadState がある場合はエラーなし', () => {
    const content = `test('example', async ({ page }) => {
  await page.goto('/catalog');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('h1')).toBeVisible({ timeout: 0 });
});`;
    const errors = validateE2eGotoNetworkidle(content, filePath);
    expect(errors).toHaveLength(0);
  });

  it('複数の goto がある場合、各 goto の直後を検証する', () => {
    const content = `test('example', async ({ page }) => {
  await page.goto('/catalog');
  await page.waitForLoadState('networkidle');
  await page.goto('/cart');
  await expect(page.locator('h1')).toBeVisible({ timeout: 0 });
});`;
    const errors = validateE2eGotoNetworkidle(content, filePath);
    expect(errors).toHaveLength(1);
  });

  it('unit テストファイルには適用しない', () => {
    const content = `test('example', async ({ page }) => {
  await page.goto('/catalog');
  await expect(page.locator('h1')).toBeVisible();
});`;
    const errors = validateE2eGotoNetworkidle(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(0);
  });

  it('red-lint-disable E1 コメントで抑制できる', () => {
    const content = `test('example', async ({ page }) => {
  // red-lint-disable E1 — SPA 中間状態のため networkidle 不使用
  await page.goto('/logout');
  await expect(page.locator('text=ログアウト中...')).toBeVisible({ timeout: 5000 });
});`;
    const errors = validateE2eGotoNetworkidle(content, filePath);
    expect(errors).toHaveLength(0);
  });
});
