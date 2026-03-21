/** US1: 商品一覧表示とステータス変更 — E2E テスト */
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

/** buyer としてログインする */
async function loginAsBuyer(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.waitForLoadState('networkidle');
  await page.locator('#email').fill('buyer@example.com');
  await page.locator('#password').fill('demo');
  await page.getByRole('button', { name: /ログイン/ }).click();
  await page.waitForURL(/\/catalog/);
  await page.waitForLoadState('networkidle');
}

test.beforeEach(async ({ request }) => {
  await request.post('/api/test/reset');
});

test.describe('商品一覧表示とステータス変更 — US1', () => {
  test('ナビゲーションに商品管理リンクが存在する', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/products');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('a[href="/admin/products"]')).toBeVisible({ timeout: 0 });
  });

  test('AC-1: 全商品がテーブル形式で表示され、各行に商品名・価格・在庫数・ステータスが含まれる', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/products');
    await page.waitForLoadState('networkidle');
    // テーブルが表示される
    await expect(page.locator('table')).toBeVisible({ timeout: 0 });
    // 商品行が表示される
    const rows = page.locator('[data-testid="product-row"]');
    await expect(rows.first()).toBeVisible({ timeout: 0 });
    const count = await rows.count();
    expect(count).toBeGreaterThanOrEqual(1);
    // 商品名が表示される
    await expect(rows.first()).toContainText(/.+/, { timeout: 0 });
    // 価格が表示される（¥記号含む）
    await expect(page.locator('text=¥').first()).toBeVisible({ timeout: 0 });
    // 在庫数が表示される（シードデータの商品の在庫数）
    await expect(rows.first()).toContainText(/\d+/, { timeout: 0 });
    // ステータスドロップダウンが表示される
    await expect(page.locator('[data-testid="status-select"]').first()).toBeVisible({ timeout: 0 });
  });

  test('AC-2: 商品が21件以上で1ページ20件表示、ページネーションで残りを閲覧できる', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/products');
    await page.waitForLoadState('networkidle');
    // シードデータ 22 件: 1ページ目に20件表示
    const rows = page.locator('[data-testid="product-row"]');
    await expect(rows).toHaveCount(20, { timeout: 0 });
    // ページネーション情報が表示される
    await expect(page.getByTestId('pagination-info')).toBeVisible({ timeout: 0 });
    await expect(page.getByTestId('pagination-info')).toContainText('全22件中', { timeout: 0 });
    // 「次へ」ボタンで2ページ目に遷移
    await page.getByTestId('pagination-next').click();
    await page.waitForLoadState('networkidle');
    // 2ページ目には残り2件が表示される
    await expect(rows).toHaveCount(2, { timeout: 5000 });
    // 2ページ目の商品は1ページ目と異なる
    await expect(page.getByTestId('pagination-info')).toContainText('21〜22件を表示', { timeout: 0 });
  });

  test('AC-3: ステータスドロップダウンを変更すると即座に反映される', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/products');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-testid="product-row"]').first()).toBeVisible({ timeout: 0 });
    // 最初の商品のステータスを「アーカイブ」に変更
    await page.locator('[data-testid="status-select"]').first().selectOption('archived');
    await page.waitForLoadState('networkidle');
    // ステータスが変更されていることを確認
    await expect(page.locator('[data-testid="status-select"]').first()).toHaveValue('archived', { timeout: 5000 });
  });

  test('AC-4: 「新規登録」ボタンで登録ページに遷移する', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/products');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('button', { name: /新規登録/i })).toBeVisible({ timeout: 0 });
    await page.getByRole('button', { name: /新規登録/i }).click();
    await expect(page).toHaveURL(/\/admin\/products\/new/, { timeout: 5000 });
  });

  test('AC-5: 「編集」リンクで編集ページに遷移する', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/products');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-testid="edit-button"]').first()).toBeVisible({ timeout: 0 });
    await page.locator('[data-testid="edit-button"]').first().click();
    await expect(page).toHaveURL(/\/admin\/products\/.*\/edit/, { timeout: 5000 });
  });

  test('AC-6: buyer権限ユーザーはアクセスが拒否される', async ({ browser }) => {
    const buyerContext = await browser.newContext();
    const page = await buyerContext.newPage();
    await loginAsBuyer(page);
    await page.goto('/admin/products');
    await page.waitForLoadState('networkidle');
    // AdminLayout によりログインページにリダイレクトされる
    await expect(page).toHaveURL(/\/admin\/login/, { timeout: 5000 });
    await buyerContext.close();
  });
});
