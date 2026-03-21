/** US2: 購入者の注文履歴・注文詳細閲覧 — E2E テスト */
import { test, expect } from '@playwright/test';

const PRODUCT_ID = '550e8400-e29b-41d4-a716-446655440000';

async function loginAsBuyer(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.waitForLoadState('networkidle');
  await page.locator('#email').fill('buyer@example.com');
  await page.locator('#password').fill('demo');
  await page.getByRole('button', { name: /ログイン/ }).click();
  await page.waitForURL(/\/catalog/);
  await page.waitForLoadState('networkidle');
}

async function createOrder(page: import('@playwright/test').Page) {
  await page.goto(`/catalog/${PRODUCT_ID}`);
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: /カートに追加/ }).click();
  await page.waitForLoadState('networkidle');
  await page.goto('/cart');
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: /注文手続きへ/ }).click();
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: /注文を確定/ }).click();
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveURL(/\/checkout\/complete/, { timeout: 5000 });
}

test.beforeEach(async ({ request }) => {
  await request.post('/api/test/reset');
});

test.describe('購入者の注文履歴・注文詳細 — US2', () => {
  test('ナビゲーションに注文履歴リンクが存在する', async ({ page }) => {
    await loginAsBuyer(page);
    await page.goto('/catalog');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('header nav a[href="/orders"]')).toBeVisible({ timeout: 0 });
  });

  test('AC-1: 注文履歴画面に注文一覧が表示される', async ({ page }) => {
    await loginAsBuyer(page);
    await createOrder(page);

    await page.goto('/orders');
    await page.waitForLoadState('networkidle');

    // 注文履歴タイトル
    await expect(page.locator('h1')).toContainText('注文', { timeout: 0 });
    // 注文行が存在する
    const orderRows = page.locator('table tbody tr, [data-testid="order-row"]');
    await expect(orderRows.first()).toBeVisible({ timeout: 5000 });
    // AC-1 (2): 注文ID先頭8桁が表示される
    const firstRow = orderRows.first();
    await expect(firstRow).toContainText(/[a-f0-9]{8}/, { timeout: 0 });
    // AC-1 (3): 注文日が表示される
    await expect(firstRow).toContainText(/\d{4}/, { timeout: 0 });
    // AC-1 (4): 商品数が表示される
    await expect(firstRow).toContainText(/\d+点/, { timeout: 0 });
    // AC-1 (5): 合計金額（税込）が表示される
    await expect(firstRow).toContainText('¥3,300', { timeout: 0 });
    // ステータスバッジが表示される
    await expect(page.locator('[data-testid="status-badge"]').first()).toBeVisible({ timeout: 0 });
  });

  test('AC-3: 注文をクリックすると注文詳細画面に遷移し全情報が表示される', async ({ page }) => {
    await loginAsBuyer(page);
    await createOrder(page);

    await page.goto('/orders');
    await page.waitForLoadState('networkidle');

    // 注文の詳細ボタンをクリック
    await page.getByRole('button', { name: /詳細/ }).first().click();
    await page.waitForLoadState('networkidle');

    // 注文詳細画面に遷移
    await expect(page).toHaveURL(/\/orders\/[a-f0-9-]+/, { timeout: 5000 });
    // AC-3 (2): 注文IDが表示される
    await expect(page.locator('text=/[a-f0-9]{8}-[a-f0-9]{4}-/')).toBeVisible({ timeout: 0 });
    // AC-3 (3): 注文日時が表示される
    await expect(page.locator('text=/\\d{4}年/')).toBeVisible({ timeout: 0 });
    // AC-3 (4): 商品名が表示される
    await expect(page.locator('text=E2Eテスト商品')).toBeVisible({ timeout: 0 });
    // ステータスバッジが表示される
    await expect(page.locator('[data-testid="status-badge"]').first()).toBeVisible({ timeout: 0 });
    // AC-3 (6): 小計・消費税・合計金額が表示される
    await expect(page.locator('p', { hasText: /小計.*¥3,000/ })).toBeVisible({ timeout: 0 });
    await expect(page.locator('p', { hasText: /消費税.*¥300/ })).toBeVisible({ timeout: 0 });
    await expect(page.locator('p', { hasText: /合計.*¥3,300/ })).toBeVisible({ timeout: 0 });
  });
});
