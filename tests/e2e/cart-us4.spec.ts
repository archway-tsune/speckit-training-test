/** US4: カートから商品を削除 — E2E テスト */
import { test, expect } from '@playwright/test';

// シードデータ: ミニマルTシャツ (stock=25, price=4980, published)
const PRODUCT_ID_A = '550e8400-e29b-41d4-a716-446655440001';
const PRODUCT_URL_A = `/catalog/${PRODUCT_ID_A}`;
// シードデータ: レザーウォレット (stock=8, price=12800, published)
const PRODUCT_ID_B = '550e8400-e29b-41d4-a716-446655440002';
const PRODUCT_URL_B = `/catalog/${PRODUCT_ID_B}`;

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

/** 商品をカートに追加する */
async function addProductToCart(page: import('@playwright/test').Page, productUrl: string) {
  await page.goto(productUrl);
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'カートに追加' }).click();
  await expect(page.locator('[role="status"], [role="alert"]').filter({ hasText: /追加|カート/ })).toBeVisible({ timeout: 5000 });
}

test.beforeEach(async ({ request }) => {
  await request.post('/api/test/reset');
});

test.describe('カートから商品を削除 — US4', () => {
  test('ナビゲーションにカートリンクが存在する', async ({ page }) => {
    await page.goto('/catalog');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('header nav a[href="/cart"]')).toBeVisible({ timeout: 0 });
  });

  test('AC-1: 削除ボタンクリックで確認ダイアログが表示される', async ({ page }) => {
    await loginAsBuyer(page);

    // 2商品をカートに追加
    await addProductToCart(page, PRODUCT_URL_A);
    await addProductToCart(page, PRODUCT_URL_B);

    // カートページに遷移
    await page.goto('/cart');
    await page.waitForLoadState('networkidle');

    // 2商品が表示されていることを確認
    await expect(page.locator('text=ミニマルTシャツ')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=レザーウォレット')).toBeVisible({ timeout: 0 });

    // ミニマルTシャツの削除ボタンをクリック
    await page.getByLabel('ミニマルTシャツを削除').click();

    // 確認ダイアログが表示される
    await expect(page.getByTestId('confirm-dialog')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=この商品をカートから削除しますか？')).toBeVisible({ timeout: 0 });
  });

  test('AC-2: 確認ダイアログで確認すると商品が削除され合計が再計算される', async ({ page }) => {
    await loginAsBuyer(page);

    // 2商品をカートに追加
    await addProductToCart(page, PRODUCT_URL_A);
    await addProductToCart(page, PRODUCT_URL_B);

    // カートページに遷移
    await page.goto('/cart');
    await page.waitForLoadState('networkidle');

    // 初期合計確認: subtotal = 4980 + 12800 = 17780
    await expect(page.locator('text=ミニマルTシャツ')).toBeVisible({ timeout: 5000 });

    // ミニマルTシャツの削除ボタンをクリック
    await page.getByLabel('ミニマルTシャツを削除').click();

    // 確認ダイアログで「削除する」をクリック
    await page.getByTestId('confirm-button').click();

    // ミニマルTシャツが削除される
    await expect(page.locator('text=ミニマルTシャツ')).not.toBeVisible({ timeout: 5000 });

    // レザーウォレットは残っている
    await expect(page.locator('text=レザーウォレット')).toBeVisible({ timeout: 0 });

    // 合計が再計算される: subtotal = 12800, tax = 1280, total = 14080
    await expect(page.locator('text=¥12,800').first()).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=¥1,280')).toBeVisible({ timeout: 0 });
    await expect(page.locator('text=¥14,080')).toBeVisible({ timeout: 0 });
  });

  test('AC-3: 確認ダイアログでキャンセルすると商品は削除されない', async ({ page }) => {
    await loginAsBuyer(page);

    // ミニマルTシャツをカートに追加
    await addProductToCart(page, PRODUCT_URL_A);

    // カートページに遷移
    await page.goto('/cart');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('text=ミニマルTシャツ')).toBeVisible({ timeout: 5000 });

    // 削除ボタンをクリック
    await page.getByLabel('ミニマルTシャツを削除').click();

    // キャンセルボタンをクリック
    await page.getByTestId('cancel-button').click();

    // 商品が残っている
    await expect(page.locator('text=ミニマルTシャツ')).toBeVisible({ timeout: 0 });

    // 合計金額が変わらない
    await expect(page.locator('text=¥4,980').first()).toBeVisible({ timeout: 0 });
  });

  test('AC-4: 最後の商品を削除するとカートが空になり空状態メッセージが表示される', async ({ page }) => {
    await loginAsBuyer(page);

    // ミニマルTシャツをカートに追加
    await addProductToCart(page, PRODUCT_URL_A);

    // カートページに遷移
    await page.goto('/cart');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('text=ミニマルTシャツ')).toBeVisible({ timeout: 5000 });

    // 削除ボタンをクリック
    await page.getByLabel('ミニマルTシャツを削除').click();

    // 確認ダイアログで「削除する」をクリック
    await page.getByTestId('confirm-button').click();

    // カートが空になり空メッセージが表示される
    await expect(page.locator('text=カートに商品がありません')).toBeVisible({ timeout: 5000 });

    // 商品一覧ページへの導線（ボタン）が表示される
    await expect(page.getByRole('button', { name: /商品一覧/ })).toBeVisible({ timeout: 0 });
  });
});
