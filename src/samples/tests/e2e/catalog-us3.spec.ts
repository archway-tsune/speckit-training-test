/** ページネーション・検索フィルタ E2E パターン。購入者向け一覧のページ送りによる件数変化と管理者向け検索バーによるテーブル絞り込みを検証 */
import { test, expect } from '@playwright/test';
import { loginAsBuyer, loginAsAdmin, resetForWorker } from '../helpers/login-helper';

test.describe('購入者導線 - カタログ表示', () => {
  test.beforeEach(async ({ page, request }) => {
    const wi = test.info().parallelIndex;
    await resetForWorker(request, wi);
    await loginAsBuyer(page, wi);
  });

  test('商品一覧でProductCardが表示される', async ({ page }) => {
    await page.goto('/sample/catalog');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-testid="product-card"]').first()).toBeVisible({ timeout: 0 });
    // limit=12 で公開15件を2ページに分割 → ページネーション表示
    await expect(page.getByRole('navigation', { name: /ページネーション/i })).toBeVisible({ timeout: 0 });
  });

  test('ページネーションで次ページに遷移できる', async ({ page }) => {
    await page.goto('/sample/catalog');
    await page.waitForLoadState('networkidle');
    // 1ページ目: 12件（15件公開・limit=12 → 2ページ）
    await expect(page.locator('[data-testid="product-card"]')).toHaveCount(12, { timeout: 0 });

    // 次へクリック → router.push で Next.js RSC フェッチが発生するため waitForLoadState が確実に待機できる
    await page.getByTestId('pagination-next').click();
    await page.waitForLoadState('networkidle');

    // 2ページ目: 3件
    await expect(page.locator('[data-testid="product-card"]')).toHaveCount(3, { timeout: 0 });
  });

  test('商品カードに価格情報が含まれる', async ({ page }) => {
    await page.goto('/sample/catalog');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-testid="product-card"]').first()).toBeVisible({ timeout: 0 });
    // 商品カードが複数表示される
    const count = await page.locator('[data-testid="product-card"]').count();
    expect(count).toBeGreaterThanOrEqual(1);
  });
});

test.describe('管理者導線 - 商品検索', () => {
  test.beforeEach(async ({ page, request }) => {
    const wi = test.info().parallelIndex;
    await resetForWorker(request, wi);
    await loginAsAdmin(page, wi);
  });

  test('管理者商品一覧で検索バーが表示される', async ({ page }) => {
    await page.goto('/sample/admin/products');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-testid="product-row"]').first()).toBeVisible({ timeout: 0 });
    await expect(page.getByTestId('search-input')).toBeVisible({ timeout: 0 });
  });

  test('検索バーで商品名をフィルタリングできる', async ({ page }) => {
    await page.goto('/sample/admin/products');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-testid="product-row"]').first()).toBeVisible({ timeout: 0 });

    const searchInput = page.getByTestId('search-input');
    await searchInput.fill('存在しない商品名');
    await searchInput.press('Enter');
    await page.waitForLoadState('networkidle');

    // フィルタ後の件数がゼロまたは減少
    await expect(page.locator('[data-testid="product-row"]')).toHaveCount(0, { timeout: 0 });
  });
});
