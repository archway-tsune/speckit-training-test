/** US4: 商品削除 — E2E テスト */
import { test, expect } from '@playwright/test';

/** admin としてログインする */
async function loginAsAdmin(page: import('@playwright/test').Page) {
  await page.goto('/admin/login');
  await page.waitForLoadState('networkidle');
  await page.locator('#email').fill('admin@example.com');
  await page.locator('#password').fill('demo');
  await page.getByRole('button', { name: /ログイン/ }).click();
  await page.waitForURL(/\/admin(?!\/login)/);
  await page.waitForLoadState('networkidle');
}

test.beforeEach(async ({ request }) => {
  await request.post('/api/test/reset');
});

test.describe('商品削除 — US4', () => {
  test('AC-1+AC-2: 削除ボタンで確認ダイアログが表示され、確認すると商品が一覧から消える', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/products');
    await page.waitForLoadState('networkidle');
    // 初期商品数を記録
    const initialCount = await page.locator('[data-testid="product-row"]').count();
    // E2Eテスト商品の行にある削除ボタンをクリック
    const targetRow = page.locator('[data-testid="product-row"]').filter({ hasText: 'E2Eテスト商品' });
    await targetRow.locator('[data-testid="delete-button"]').click();
    // 確認ダイアログが表示される（AC-1）
    await expect(page.locator('[data-testid="confirm-dialog"]')).toBeVisible({ timeout: 5000 });
    // 確認ボタンをクリック
    await page.locator('[data-testid="confirm-button"]').click();
    // 商品が一覧から消える（AC-2）— 該当商品が表示されない
    await expect(page.locator('[data-testid="product-row"]').filter({ hasText: 'E2Eテスト商品' })).toHaveCount(0, { timeout: 5000 });
    // ページネーション情報で総件数が減っている
    await expect(page.getByTestId('pagination-info')).toContainText('全21件中', { timeout: 5000 });
  });

  test('AC-3: 確認ダイアログでキャンセルすると商品は削除されない', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/products');
    await page.waitForLoadState('networkidle');
    // 初期商品数を記録
    const initialCount = await page.locator('[data-testid="product-row"]').count();
    // E2Eテスト商品の削除ボタンをクリック
    const targetRow = page.locator('[data-testid="product-row"]').filter({ hasText: 'E2Eテスト商品' });
    await targetRow.locator('[data-testid="delete-button"]').click();
    // 確認ダイアログが表示される
    await expect(page.locator('[data-testid="confirm-dialog"]')).toBeVisible({ timeout: 5000 });
    // キャンセルボタンをクリック
    await page.locator('[data-testid="cancel-button"]').click();
    // ダイアログが閉じる
    await expect(page.locator('[data-testid="confirm-dialog"]')).toBeHidden({ timeout: 5000 });
    // 商品は削除されない — 商品数が変わらない
    await expect(page.locator('[data-testid="product-row"]')).toHaveCount(initialCount, { timeout: 0 });
    // 該当商品が表示されたまま
    await expect(targetRow).toBeVisible();
  });
});
