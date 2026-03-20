import { describe, it, expect, beforeEach } from 'vitest';
import { validateE2eExpectTimeout } from '../../../../scripts/red-lint-rules';

describe('validateE2eExpectTimeout', () => {
  let filePath: string;

  beforeEach(() => {
    filePath = 'tests/e2e/catalog-us1.spec.ts';
  });

  it('expect(page).xxx に timeout 指定がない場合はエラーを返す', () => {
    const content = `test('example', async ({ page }) => {
  await page.goto('/catalog');
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveURL(/\\/catalog/, { timeout: 0 });
  await expect(page).toHaveTitle('Catalog');
});`;
    const errors = validateE2eExpectTimeout(content, filePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('E3');
    expect(errors[0]).toContain(':5');
  });

  it('expect(page).xxx に timeout: 0 がある場合はエラーなし', () => {
    const content = `test('example', async ({ page }) => {
  await expect(page).toHaveURL(/\\/catalog/, { timeout: 0 });
});`;
    const errors = validateE2eExpectTimeout(content, filePath);
    expect(errors).toHaveLength(0);
  });

  it('expect(page).xxx に timeout: 5000 がある場合はエラーなし', () => {
    const content = `test('example', async ({ page }) => {
  await expect(page).toHaveURL(/\\/checkout/, { timeout: 5000 });
});`;
    const errors = validateE2eExpectTimeout(content, filePath);
    expect(errors).toHaveLength(0);
  });

  it('expect(page.locator(...)) は対象外（locator アサーション）', () => {
    const content = `test('example', async ({ page }) => {
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.getByRole('button')).toHaveText('Submit');
});`;
    const errors = validateE2eExpectTimeout(content, filePath);
    expect(errors).toHaveLength(0);
  });

  it('expect(newPage).xxx に timeout 指定がない場合はエラーを返す', () => {
    const content = `test('example', async ({ page }) => {
  const newPage = await context.newPage();
  await expect(newPage).toHaveURL(/\\/result/);
});`;
    const errors = validateE2eExpectTimeout(content, filePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('E3');
  });

  it('unit テストファイルには適用しない', () => {
    const content = `test('example', () => {
  expect(page).toHaveURL('/test');
});`;
    const errors = validateE2eExpectTimeout(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(0);
  });

  it('expect(変数) は対象外', () => {
    const content = `test('example', async ({ page }) => {
  const count = await page.locator('tr').count();
  expect(count).toBeGreaterThan(0);
});`;
    const errors = validateE2eExpectTimeout(content, filePath);
    expect(errors).toHaveLength(0);
  });
});
