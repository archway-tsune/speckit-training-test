/** US2: 商品詳細表示 — E2E テスト */
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ request }) => {
  await request.post('/api/test/reset');
});

test.describe('商品詳細表示 — US2', () => {
  test('AC-1: 在庫のある商品の詳細ページに商品画像・商品名・価格・説明文・在庫数と有効なカートボタンが表示される', async ({ page }) => {
    await page.goto('/catalog/550e8400-e29b-41d4-a716-446655440000');
    await page.waitForLoadState('networkidle');
    // 商品名が見出しとして表示される
    await expect(page.locator('h1')).toContainText('E2Eテスト商品', { timeout: 0 });
    // 価格が表示される
    await expect(page.locator('text=¥3,000')).toBeVisible({ timeout: 0 });
    // 説明文が表示される
    await expect(page.locator('text=E2Eテスト用のデモ商品です。')).toBeVisible({ timeout: 0 });
    // 在庫数が表示される
    await expect(page.locator('text=在庫数: 10')).toBeVisible({ timeout: 0 });
    // 「カートに追加」ボタンが有効
    const addToCartButton = page.getByRole('button', { name: /カートに追加/i });
    await expect(addToCartButton).toBeVisible({ timeout: 0 });
    await expect(addToCartButton).toBeEnabled({ timeout: 0 });
  });

  test('AC-2: 在庫切れ商品の詳細ページで「カートに追加」ボタンが無効化されている', async ({ page }) => {
    await page.goto('/catalog/550e8400-e29b-41d4-a716-446655440004');
    await page.waitForLoadState('networkidle');
    // 商品情報が表示される
    await expect(page.locator('h1')).toContainText('ウールニット', { timeout: 0 });
    await expect(page.locator('text=¥15,800')).toBeVisible({ timeout: 0 });
    await expect(page.locator('text=在庫数: 0')).toBeVisible({ timeout: 0 });
    // 「カートに追加」ボタンが無効化
    const addToCartButton = page.getByRole('button', { name: /カートに追加/i });
    await expect(addToCartButton).toBeDisabled({ timeout: 0 });
  });

  test('AC-3: 画像未設定の商品にプレースホルダー画像が表示される', async ({ page }) => {
    await page.goto('/catalog/550e8400-e29b-41d4-a716-446655440015');
    await page.waitForLoadState('networkidle');
    // 商品名が表示される
    await expect(page.locator('h1')).toContainText('画像なしサンプル商品', { timeout: 0 });
    // プレースホルダー画像が表示される
    await expect(page.getByTestId('image-placeholder')).toBeVisible({ timeout: 0 });
  });

  test('AC-4: 「戻る」ナビゲーションで商品一覧ページに遷移する', async ({ page }) => {
    await page.goto('/catalog/550e8400-e29b-41d4-a716-446655440000');
    await page.waitForLoadState('networkidle');
    // 「戻る」ボタンをクリック
    await page.getByRole('button', { name: /戻る/i }).click();
    await page.waitForLoadState('networkidle');
    // 商品一覧ページに遷移する
    await expect(page).toHaveURL(/\/catalog$/, { timeout: 5000 });
  });

  test('AC-5: 存在しない商品IDでアクセスするとエラーメッセージが表示される', async ({ page }) => {
    await page.goto('/catalog/550e8400-e29b-41d4-a716-446655440999');
    await page.waitForLoadState('networkidle');
    // エラーメッセージが表示される
    await expect(page.locator('text=商品が見つかりません')).toBeVisible({ timeout: 0 });
  });

  test('ヘッダーナビに商品一覧リンクが存在する', async ({ page }) => {
    await page.goto('/catalog/550e8400-e29b-41d4-a716-446655440000');
    await page.waitForLoadState('networkidle');
    // ヘッダーナビに商品一覧リンクが存在する
    await expect(page.locator('header a[href="/catalog"]')).toBeVisible({ timeout: 0 });
  });
});
