/** US2: カート内容の確認 — E2E テスト */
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

test.describe('カート内容の確認 — US2', () => {
  test('ナビゲーションにカートリンクが存在する', async ({ page }) => {
    await page.goto('/catalog');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('header nav a[href="/cart"]')).toBeVisible({ timeout: 0 });
  });

  test('AC-1: カートページで商品一覧（商品名・単価・数量・小計）と合計金額（商品合計・消費税・総合計）が表示される', async ({ page }) => {
    await loginAsBuyer(page);

    // ミニマルTシャツ (¥4,980) をカートに追加
    await addProductToCart(page, PRODUCT_URL_A);

    // カートページに遷移
    await page.goto('/cart');
    await page.waitForLoadState('networkidle');

    // (1) 商品名が表示される
    await expect(page.locator('text=ミニマルTシャツ')).toBeVisible({ timeout: 5000 });

    // (2) 単価が表示される (¥4,980) — qty=1 のため小計・subtotal も同額で複数マッチ
    await expect(page.locator('text=¥4,980').first()).toBeVisible({ timeout: 0 });

    // (3) 数量が表示される
    await expect(page.getByTestId('quantity-value').first()).toHaveText('1', { timeout: 0 });

    // (4) 小計が表示される (¥4,980 × 1 = ¥4,980 — 単価と同じ)
    // (5) 商品合計が表示される
    // (6) 消費税が表示される (Math.floor(4980 * 0.1) = 498 → ¥498)
    await expect(page.locator('text=¥498')).toBeVisible({ timeout: 0 });

    // (7) 総合計が表示される (4980 + 498 = 5478 → ¥5,478)
    await expect(page.locator('text=¥5,478')).toBeVisible({ timeout: 0 });
  });

  test('AC-2: 複数商品で合計金額が正しく計算される', async ({ page }) => {
    await loginAsBuyer(page);

    // ミニマルTシャツ (¥4,980) を追加
    await addProductToCart(page, PRODUCT_URL_A);
    // レザーウォレット (¥12,800) を追加
    await addProductToCart(page, PRODUCT_URL_B);

    // カートページに遷移
    await page.goto('/cart');
    await page.waitForLoadState('networkidle');

    // 商品合計: 4980 + 12800 = 17780 → ¥17,780
    await expect(page.locator('text=¥17,780')).toBeVisible({ timeout: 5000 });

    // 消費税: Math.floor(17780 * 0.1) = 1778 → ¥1,778
    await expect(page.locator('text=¥1,778')).toBeVisible({ timeout: 0 });

    // 総合計: 17780 + 1778 = 19558 → ¥19,558
    await expect(page.locator('text=¥19,558')).toBeVisible({ timeout: 0 });

    // 2商品が表示される
    await expect(page.locator('text=ミニマルTシャツ')).toBeVisible({ timeout: 0 });
    await expect(page.locator('text=レザーウォレット')).toBeVisible({ timeout: 0 });
  });

  test('AC-3: 空のカートで「カートに商品がありません」メッセージと商品一覧リンクが表示される', async ({ page }) => {
    await loginAsBuyer(page);

    // 空のカートページに遷移
    await page.goto('/cart');
    await page.waitForLoadState('networkidle');

    // (1) 空メッセージが表示される
    await expect(page.locator('text=カートに商品がありません')).toBeVisible({ timeout: 5000 });

    // (2) 商品一覧ページへの導線（ボタン）が表示される
    await expect(page.getByRole('button', { name: /商品一覧/ })).toBeVisible({ timeout: 0 });
  });
});
