/** US2: 商品新規登録 — E2E テスト */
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

/** 一覧ページの商品行数を取得する */
async function getProductRowCount(page: import('@playwright/test').Page): Promise<number> {
  await page.goto('/admin/products');
  await page.waitForLoadState('networkidle');
  return page.locator('[data-testid="product-row"]').count();
}

test.beforeEach(async ({ request }) => {
  await request.post('/api/test/reset');
});

test.describe('商品新規登録 — US2', () => {
  test('AC-1: 必須項目を入力して登録すると「下書き」ステータスで作成され一覧に表示される', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/products/new');
    await page.waitForLoadState('networkidle');
    await page.getByLabel(/商品名/).fill('E2Eテスト新規商品');
    await page.getByLabel(/価格/).fill('2500');
    await page.getByRole('button', { name: /登録|保存/i }).click();
    // 商品一覧ページに遷移する
    await expect(page).toHaveURL(/\/admin\/products$/, { timeout: 5000 });
    await page.waitForLoadState('networkidle');
    // 登録した商品が一覧に表示される
    const newRow = page.locator('[data-testid="product-row"]').filter({ hasText: 'E2Eテスト新規商品' });
    await expect(newRow).toBeVisible({ timeout: 5000 });
    // 「下書き」ステータスで作成される
    await expect(newRow.locator('[data-testid="status-select"]')).toHaveValue('draft');
  });

  test('AC-2: 商品名を空のまま登録するとバリデーションエラーが表示され商品は作成されない', async ({ page }) => {
    await loginAsAdmin(page);
    // 初期商品数を記録
    const initialCount = await getProductRowCount(page);
    // 新規登録ページへ
    await page.goto('/admin/products/new');
    await page.waitForLoadState('networkidle');
    await page.getByLabel(/価格/).fill('1000');
    await page.getByRole('button', { name: /登録|保存/i }).click();
    // HTML5 required バリデーションにより送信されない — フィールドが invalid
    const nameInput = page.getByLabel(/商品名/);
    const isInvalid = await nameInput.evaluate((el) => !(el as HTMLInputElement).validity.valid);
    expect(isInvalid).toBe(true);
    // ページ遷移しない
    await expect(page).toHaveURL(/\/admin\/products\/new/, { timeout: 5000 });
    // 商品は作成されない — 一覧の商品数が変わらない
    await page.goto('/admin/products');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-testid="product-row"]')).toHaveCount(initialCount, { timeout: 0 });
  });

  test('AC-3: 価格に負の数値を入力するとバリデーションエラーが表示され商品は作成されない', async ({ page }) => {
    await loginAsAdmin(page);
    // 初期商品数を記録
    const initialCount = await getProductRowCount(page);
    // 新規登録ページへ
    await page.goto('/admin/products/new');
    await page.waitForLoadState('networkidle');
    await page.getByLabel(/商品名/).fill('テスト商品');
    await page.getByLabel(/価格/).fill('-1');
    await page.getByRole('button', { name: /登録|保存/i }).click();
    // サーバーバリデーションエラーが AlertBanner に表示される
    await expect(page.locator('.bg-red-50')).toBeVisible({ timeout: 5000 });
    // ページ遷移しない
    await expect(page).toHaveURL(/\/admin\/products\/new/, { timeout: 5000 });
    // 商品は作成されない — 一覧の商品数が変わらない
    await page.goto('/admin/products');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-testid="product-row"]')).toHaveCount(initialCount, { timeout: 0 });
  });

  test('AC-4: キャンセルボタンで商品一覧に戻り商品は作成されない', async ({ page }) => {
    await loginAsAdmin(page);
    // 初期商品数を記録
    const initialCount = await getProductRowCount(page);
    // 新規登録ページへ
    await page.goto('/admin/products/new');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: /キャンセル/i }).click();
    // 商品一覧に遷移する
    await expect(page).toHaveURL(/\/admin\/products$/, { timeout: 5000 });
    await page.waitForLoadState('networkidle');
    // 商品は作成されない — 一覧の商品数が変わらない
    await expect(page.locator('[data-testid="product-row"]')).toHaveCount(initialCount, { timeout: 0 });
  });

  test('AC-5: 全フィールドを入力して登録すると全データが保存される', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/products/new');
    await page.waitForLoadState('networkidle');
    await page.getByLabel(/商品名/).fill('フル入力テスト商品');
    await page.getByLabel(/価格/).fill('9800');
    await page.getByLabel(/説明/).fill('テスト用の商品説明文です');
    await page.getByLabel(/画像URL/).fill('https://example.com/test.jpg');
    await page.getByLabel(/在庫数/).fill('25');
    await page.getByRole('button', { name: /登録|保存/i }).click();
    await expect(page).toHaveURL(/\/admin\/products$/, { timeout: 5000 });
    await page.waitForLoadState('networkidle');
    // 登録した商品が一覧に表示される
    await expect(page.locator('text=フル入力テスト商品')).toBeVisible({ timeout: 5000 });
  });
});
