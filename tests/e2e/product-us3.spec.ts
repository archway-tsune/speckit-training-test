/** US3: 商品編集 — E2E テスト */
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

// シードデータ: id=550e8400-e29b-41d4-a716-446655440000 'E2Eテスト商品' price=3000 stock=10
const SEED_PRODUCT_ID = '550e8400-e29b-41d4-a716-446655440000';

test.beforeEach(async ({ request }) => {
  await request.post('/api/test/reset');
});

test.describe('商品編集 — US3', () => {
  test('AC-1: 編集ページを開くと既存データがフォームにプリロードされる', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto(`/admin/products/${SEED_PRODUCT_ID}/edit`);
    await page.waitForLoadState('networkidle');
    // 商品名がプリロードされる
    await expect(page.getByLabel(/商品名/)).toHaveValue('E2Eテスト商品');
    // 価格がプリロードされる
    await expect(page.getByLabel(/価格/)).toHaveValue('3000');
    // 説明がプリロードされる
    await expect(page.getByLabel(/説明/)).toHaveValue('E2Eテスト用のデモ商品です。');
    // 画像URLがプリロードされる
    await expect(page.getByLabel(/画像URL/)).toHaveValue('https://picsum.photos/seed/test/400/400');
    // 在庫数がプリロードされる
    await expect(page.getByLabel(/在庫数/)).toHaveValue('10');
  });

  test('AC-2: 価格を変更して保存すると価格が更新され一覧に遷移する', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto(`/admin/products/${SEED_PRODUCT_ID}/edit`);
    await page.waitForLoadState('networkidle');
    // 価格を2000に変更
    const priceInput = page.getByLabel(/価格/);
    await priceInput.fill('2000');
    // 保存ボタンをクリック
    await page.getByRole('button', { name: /保存/i }).click();
    // 商品一覧ページに遷移する
    await expect(page).toHaveURL(/\/admin\/products$/, { timeout: 5000 });
    await page.waitForLoadState('networkidle');
    // 該当商品行で価格が更新されている
    const productRow = page.locator('[data-testid="product-row"]').filter({ hasText: 'E2Eテスト商品' });
    await expect(productRow).toBeVisible({ timeout: 5000 });
    await expect(productRow).toContainText('¥2,000');
    // 他のフィールドは変更されない（商品名・在庫数）
    await expect(productRow).toContainText('E2Eテスト商品');
    await expect(productRow).toContainText('10');
  });

  test('AC-3: 商品名を空にして保存するとバリデーションエラーが表示され変更は保存されない', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto(`/admin/products/${SEED_PRODUCT_ID}/edit`);
    await page.waitForLoadState('networkidle');
    // 商品名を空にする
    const nameInput = page.getByLabel(/商品名/);
    await nameInput.fill('');
    // 保存ボタンをクリック
    await page.getByRole('button', { name: /保存/i }).click();
    // HTML5 required バリデーションにより送信されない — フィールドが invalid
    const isInvalid = await nameInput.evaluate((el) => !(el as HTMLInputElement).validity.valid);
    expect(isInvalid).toBe(true);
    // ページ遷移しない
    await expect(page).toHaveURL(new RegExp(`/admin/products/${SEED_PRODUCT_ID}/edit`), { timeout: 5000 });
    // 変更は保存されない — 一覧で元の価格が維持されている
    await page.goto('/admin/products');
    await page.waitForLoadState('networkidle');
    const productRow = page.locator('[data-testid="product-row"]').filter({ hasText: 'E2Eテスト商品' });
    await expect(productRow).toContainText('¥3,000');
  });

  test('AC-4: キャンセルボタンで商品一覧に戻り変更は保存されない', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto(`/admin/products/${SEED_PRODUCT_ID}/edit`);
    await page.waitForLoadState('networkidle');
    // 価格を変更する（保存はしない）
    await page.getByLabel(/価格/).fill('9999');
    // キャンセルボタンをクリック
    await page.getByRole('button', { name: /キャンセル/i }).click();
    // 商品一覧ページに遷移する
    await expect(page).toHaveURL(/\/admin\/products$/, { timeout: 5000 });
    await page.waitForLoadState('networkidle');
    // 変更は保存されない — 元の価格が維持されている
    const productRow = page.locator('[data-testid="product-row"]').filter({ hasText: 'E2Eテスト商品' });
    await expect(productRow).toContainText('¥3,000');
  });

  test('AC-5: 存在しない商品IDで編集ページにアクセスすると404エラーが表示される', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/products/00000000-0000-0000-0000-000000000099/edit');
    await page.waitForLoadState('networkidle');
    // エラーメッセージが表示される
    await expect(page.locator('text=商品が見つかりません').or(page.locator('text=エラー').or(page.locator('text=見つかりません')))).toBeVisible({ timeout: 5000 });
  });
});
