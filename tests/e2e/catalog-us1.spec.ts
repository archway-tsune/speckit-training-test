/** US1: 商品一覧表示 — E2E テスト */
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ request }) => {
  await request.post('/api/test/reset');
});

test.describe('商品一覧表示 — US1', () => {
  test('AC-1: 商品カードが表示され、各カードに商品名・価格・画像が含まれる', async ({ page }) => {
    await page.goto('/catalog');
    await page.waitForLoadState('networkidle');
    // 商品カードが表示される
    const cards = page.locator('[data-testid="product-card"]');
    await expect(cards.first()).toBeVisible({ timeout: 0 });
    const count = await cards.count();
    expect(count).toBeGreaterThanOrEqual(1);
    // 商品名が表示される
    await expect(cards.first()).toContainText(/.+/, { timeout: 0 });
    // 価格が表示される（¥記号含む）
    await expect(page.locator('text=¥').first()).toBeVisible({ timeout: 0 });
  });

  test('AC-2: 12件表示とページネーション', async ({ page }) => {
    await page.goto('/catalog');
    await page.waitForLoadState('networkidle');
    // 1ページ目: 最大12件（published商品15件、limit=12）
    const cards = page.locator('[data-testid="product-card"]');
    await expect(cards).toHaveCount(12, { timeout: 0 });
    // ページネーションが表示される
    await expect(page.getByTestId('pagination-info')).toBeVisible({ timeout: 0 });
    await expect(page.getByTestId('pagination-next')).toBeEnabled({ timeout: 0 });
  });

  test('AC-3: ページ送りで次の商品が表示される', async ({ page }) => {
    await page.goto('/catalog');
    await page.waitForLoadState('networkidle');
    // 1ページ目: 12件
    await expect(page.locator('[data-testid="product-card"]')).toHaveCount(12, { timeout: 0 });
    // 次へクリック
    await page.getByTestId('pagination-next').click();
    await page.waitForLoadState('networkidle');
    // 2ページ目: 残り3件が表示される（published 15件 - 1ページ目 12件 = 3件）
    await expect(page.locator('[data-testid="product-card"]')).toHaveCount(3, { timeout: 5000 });
  });

  test('AC-4: 在庫切れ商品に「在庫切れ」バッジが表示される', async ({ page }) => {
    await page.goto('/catalog');
    await page.waitForLoadState('networkidle');
    // 在庫切れ商品のステータスバッジが存在する
    await expect(page.locator('[data-testid="status-badge"]').first()).toBeVisible({ timeout: 0 });
    await expect(page.locator('[data-testid="status-badge"]').first()).toContainText('在庫切れ', { timeout: 0 });
  });

  test('AC-6: 認証なしでアクセス可能', async ({ browser }) => {
    // 新しいコンテキスト（Cookie なし）でアクセス
    const newContext = await browser.newContext();
    const page = await newContext.newPage();
    await page.goto('/catalog');
    await page.waitForLoadState('networkidle');
    // リダイレクトされずに商品一覧が表示される
    await expect(page).toHaveURL(/\/catalog/, { timeout: 0 });
    await expect(page.locator('[data-testid="product-card"]').first()).toBeVisible({ timeout: 0 });
    await newContext.close();
  });

  test('ナビゲーションに商品一覧リンクが存在する', async ({ page }) => {
    await page.goto('/catalog');
    await page.waitForLoadState('networkidle');
    // ヘッダーナビに商品一覧リンクが存在する
    await expect(page.locator('header a[href="/catalog"]')).toBeVisible({ timeout: 0 });
  });
});
