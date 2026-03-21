/** US1: チェックアウトと注文確定 — E2E テスト */
import { test, expect } from '@playwright/test';

// シードデータ: E2Eテスト商品 (stock=10, price=3000, published)
const PRODUCT_ID = '550e8400-e29b-41d4-a716-446655440000';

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

/** カートに商品を追加する */
async function addProductToCart(page: import('@playwright/test').Page) {
  await page.goto(`/catalog/${PRODUCT_ID}`);
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: /カートに追加/ }).click();
  await page.waitForLoadState('networkidle');
}

test.beforeEach(async ({ request }) => {
  await request.post('/api/test/reset');
});

test.describe('チェックアウトと注文確定 — US1', () => {
  test('ナビゲーションに注文履歴リンクが存在する', async ({ page }) => {
    await loginAsBuyer(page);
    await page.goto('/catalog');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('header nav a[href="/orders"]')).toBeVisible({ timeout: 0 });
  });

  test('AC-1: カートに商品がある場合、商品一覧と合計金額が表示され「注文手続きへ」ボタンが表示される', async ({ page }) => {
    await loginAsBuyer(page);
    await addProductToCart(page);

    await page.goto('/cart');
    await page.waitForLoadState('networkidle');

    // 商品名が表示される
    await expect(page.locator('text=E2Eテスト商品')).toBeVisible({ timeout: 0 });
    // 合計金額が表示される
    await expect(page.locator('[data-testid="cart-subtotal"]')).toBeVisible({ timeout: 0 });
    // 「注文手続きへ」ボタンが表示される
    await expect(page.getByRole('button', { name: /注文手続きへ/ })).toBeVisible({ timeout: 0 });
  });

  test('AC-2: 「注文手続きへ」クリックでチェックアウト画面に遷移し注文内容が表示される', async ({ page }) => {
    await loginAsBuyer(page);
    await addProductToCart(page);

    await page.goto('/cart');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: /注文手続きへ/ }).click();
    await page.waitForLoadState('networkidle');

    // チェックアウト画面に遷移
    await expect(page).toHaveURL(/\/checkout/, { timeout: 5000 });
    // 商品一覧が表示される
    await expect(page.locator('text=E2Eテスト商品')).toBeVisible({ timeout: 0 });
    // 小計が表示される
    await expect(page.locator('[data-testid="checkout-subtotal"]')).toBeVisible({ timeout: 0 });
    // 消費税が表示される
    await expect(page.locator('[data-testid="checkout-tax"]')).toBeVisible({ timeout: 0 });
    // 合計金額が表示される
    await expect(page.locator('[data-testid="checkout-total"]')).toBeVisible({ timeout: 0 });
  });

  test('AC-3: 「注文を確定」クリックで注文完了画面に遷移し注文IDとお礼メッセージが表示される', async ({ page }) => {
    await loginAsBuyer(page);
    await addProductToCart(page);

    await page.goto('/cart');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: /注文手続きへ/ }).click();
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/\/checkout/, { timeout: 5000 });

    await page.getByRole('button', { name: /注文を確定/ }).click();
    await page.waitForLoadState('networkidle');

    // 注文完了画面に遷移
    await expect(page).toHaveURL(/\/checkout\/complete/, { timeout: 5000 });
    // お礼メッセージが表示される
    await expect(page.locator('text=ご注文ありがとうございます')).toBeVisible({ timeout: 0 });
    // 注文IDが表示される
    await expect(page.locator('[data-testid="order-id"]')).toBeVisible({ timeout: 0 });
  });

  test('AC-4: 注文確定後、カートが空になっている', async ({ page }) => {
    await loginAsBuyer(page);
    await addProductToCart(page);

    await page.goto('/cart');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: /注文手続きへ/ }).click();
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: /注文を確定/ }).click();
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/\/checkout\/complete/, { timeout: 5000 });

    // カート画面に戻る
    await page.goto('/cart');
    await page.waitForLoadState('networkidle');

    // カートが空（商品が表示されない）
    await expect(page.locator('text=E2Eテスト商品')).not.toBeVisible({ timeout: 0 });
  });

  test('AC-5: カートが空の場合「注文手続きへ」ボタンが非表示', async ({ page }) => {
    await loginAsBuyer(page);

    await page.goto('/cart');
    await page.waitForLoadState('networkidle');

    // 「注文手続きへ」ボタンが非表示
    await expect(page.getByRole('button', { name: /注文手続きへ/ })).not.toBeVisible({ timeout: 0 });
  });
});
