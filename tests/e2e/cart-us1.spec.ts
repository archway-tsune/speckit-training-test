/** US1: カートに商品を追加 — E2E テスト */
import { test, expect } from '@playwright/test';

// シードデータ: ミニマルTシャツ (stock=25, price=4980, published)
const PRODUCT_ID = '550e8400-e29b-41d4-a716-446655440001';
const PRODUCT_URL = `/catalog/${PRODUCT_ID}`;
// シードデータ: ウールニット (stock=0, published)
const OUT_OF_STOCK_ID = '550e8400-e29b-41d4-a716-446655440004';
const OUT_OF_STOCK_URL = `/catalog/${OUT_OF_STOCK_ID}`;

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

test.describe('カートに商品を追加 — US1', () => {
  test('ナビゲーションにカートリンクが存在する', async ({ page }) => {
    await page.goto('/catalog');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('header nav a[href="/cart"]')).toBeVisible({ timeout: 0 });
  });

  test('AC-1: 商品がカートに追加され、成功フィードバックが表示され、カートアイコン件数が更新される', async ({ page }) => {
    await loginAsBuyer(page);
    await page.goto(PRODUCT_URL);
    await page.waitForLoadState('networkidle');

    // 「カートに追加」ボタンをクリック
    await page.getByRole('button', { name: 'カートに追加' }).click();

    // (1) 成功フィードバック（トースト）が表示される
    await expect(page.locator('[role="status"], [role="alert"]').filter({ hasText: /追加|カート/ })).toBeVisible({ timeout: 5000 });

    // (2) ヘッダーのカートアイコン件数が更新される
    await expect(page.getByTestId('cart-count')).toBeVisible({ timeout: 5000 });
    await expect(page.getByTestId('cart-count')).toHaveText('1', { timeout: 5000 });
  });

  test('AC-2: 同一商品の再追加で数量が増加する', async ({ page }) => {
    await loginAsBuyer(page);
    await page.goto(PRODUCT_URL);
    await page.waitForLoadState('networkidle');

    // 1回目の追加
    await page.getByRole('button', { name: 'カートに追加' }).click();
    await expect(page.getByTestId('cart-count')).toHaveText('1', { timeout: 5000 });

    // 2回目の追加（同一商品）
    await page.getByRole('button', { name: 'カートに追加' }).click();
    await expect(page.getByTestId('cart-count')).toHaveText('2', { timeout: 5000 });
  });

  test('AC-3: 在庫不足時にエラーメッセージが表示される', async ({ page }) => {
    await loginAsBuyer(page);

    // シードデータの E2Eテスト商品 (stock=10) を使い在庫数まで追加
    const limitedId = '550e8400-e29b-41d4-a716-446655440000';
    const limitedUrl = `/catalog/${limitedId}`;

    // まず10回追加して在庫上限にする — APIで直接追加
    await page.goto(limitedUrl);
    await page.waitForLoadState('networkidle');

    // 10個分追加するため繰り返し
    for (let i = 0; i < 10; i++) {
      await page.getByRole('button', { name: 'カートに追加' }).click();
      // 各追加のフィードバックを待つ
      await expect(page.getByTestId('cart-count')).toHaveText(String(i + 1), { timeout: 5000 });
    }

    // 11回目の追加 → 在庫不足エラー
    await page.getByRole('button', { name: 'カートに追加' }).click();
    await expect(page.locator('[role="status"], [role="alert"]').filter({ hasText: /在庫/ })).toBeVisible({ timeout: 5000 });
  });

  test('AC-4: 在庫切れ商品のカート追加ボタンが無効化されている', async ({ page }) => {
    await loginAsBuyer(page);
    await page.goto(OUT_OF_STOCK_URL);
    await page.waitForLoadState('networkidle');

    // ボタンが disabled
    await expect(page.getByRole('button', { name: 'カートに追加' })).toBeDisabled({ timeout: 0 });
  });

  test('AC-5: カート追加処理中にボタンが無効化される（二重送信防止）', async ({ page }) => {
    await loginAsBuyer(page);
    await page.goto(PRODUCT_URL);
    await page.waitForLoadState('networkidle');

    const addButton = page.getByRole('button', { name: 'カートに追加' });

    // クリック直後にボタンが disabled になることを確認
    await addButton.click();
    await expect(addButton).toBeDisabled({ timeout: 5000 });
  });

  test('AC-6: 未ログイン時にカート追加でログインページにリダイレクトされ、ログイン後に元のページに戻る', async ({ browser }) => {
    const newContext = await browser.newContext();
    const page = await newContext.newPage();

    await page.goto(PRODUCT_URL);
    await page.waitForLoadState('networkidle');

    // カートに追加をクリック
    await page.getByRole('button', { name: 'カートに追加' }).click();

    // (1) ログインページにリダイレクトされる（callbackUrl パラメータ含む）
    await expect(page).toHaveURL(/\/login/, { timeout: 5000 });
    await expect(page).toHaveURL(/callbackUrl/, { timeout: 0 });

    // (2) ログイン後に元の商品詳細ページに戻る
    await page.waitForLoadState('networkidle');
    await page.locator('#email').fill('buyer@example.com');
    await page.locator('#password').fill('demo');
    await page.getByRole('button', { name: /ログイン/ }).click();
    await expect(page).toHaveURL(new RegExp(PRODUCT_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), { timeout: 5000 });

    await newContext.close();
  });
});
