/** US3: 管理者の注文管理 — E2E テスト */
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

async function loginAsAdmin(page: import('@playwright/test').Page) {
  await page.goto('/admin/login');
  await page.waitForLoadState('networkidle');
  await page.locator('#email').fill('admin@example.com');
  await page.locator('#password').fill('demo');
  await page.getByRole('button', { name: /ログイン/ }).click();
  await page.waitForURL(/\/admin(?!\/login)/);
  await page.waitForLoadState('networkidle');
}

async function createOrderAsBuyer(page: import('@playwright/test').Page) {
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

test.describe('管理者の注文管理 — US3', () => {
  test('ナビゲーションに注文管理リンクが存在する', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('nav a[href="/admin/orders"]')).toBeVisible({ timeout: 0 });
  });

  test('AC-1: 管理者が全ユーザーの注文一覧を閲覧できる', async ({ page }) => {
    // buyer で注文を作成
    await loginAsBuyer(page);
    await createOrderAsBuyer(page);

    // ログアウトして admin でログイン
    // red-lint-disable E1 — /logout はクライアントリダイレクトのため networkidle 到達不可
    await page.goto('/logout');
    await page.waitForURL(/\/login/, { timeout: 5000 });
    await loginAsAdmin(page);

    await page.goto('/admin/orders');
    await page.waitForLoadState('networkidle');

    // AC-1 (1): 注文一覧タイトルが表示される
    await expect(page.getByRole('heading', { name: '注文管理' })).toBeVisible({ timeout: 0 });
    // AC-1 (1): 注文行が存在する
    const orderRows = page.locator('table tbody tr');
    await expect(orderRows.first()).toBeVisible({ timeout: 5000 });
    // AC-1 (1): ステータスバッジが表示される
    await expect(page.locator('[data-testid="status-badge"]').first()).toBeVisible({ timeout: 0 });
  });

  test('AC-2: ステータスフィルタで絞り込める', async ({ page }) => {
    // buyer で注文を作成（ステータスは pending になる）
    await loginAsBuyer(page);
    await createOrderAsBuyer(page);

    // red-lint-disable E1 — /logout はクライアントリダイレクトのため networkidle 到達不可
    await page.goto('/logout');
    await page.waitForURL(/\/login/, { timeout: 5000 });
    await loginAsAdmin(page);

    await page.goto('/admin/orders');
    await page.waitForLoadState('networkidle');

    // 注文行が存在することを確認
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 5000 });

    // フィルタで「配送完了」を選択（注文が0件になるはず）
    await page.locator('#status-filter').selectOption('delivered');
    await page.waitForLoadState('networkidle');

    // 注文がないメッセージまたは空のテーブルが表示される
    // pending の注文は表示されないことを確認
    const pendingBadges = page.locator('[data-testid="status-badge"]', { hasText: '処理待ち' });
    await expect(pendingBadges).toHaveCount(0, { timeout: 5000 });
  });

  test('AC-3: pending → confirmed ステータス更新', async ({ page }) => {
    // buyer で注文を作成
    await loginAsBuyer(page);
    await createOrderAsBuyer(page);

    // red-lint-disable E1 — /logout はクライアントリダイレクトのため networkidle 到達不可
    await page.goto('/logout');
    await page.waitForURL(/\/login/, { timeout: 5000 });
    await loginAsAdmin(page);

    await page.goto('/admin/orders');
    await page.waitForLoadState('networkidle');

    // 注文詳細へ遷移
    await page.getByRole('button', { name: /詳細/ }).first().click();
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/\/admin\/orders\/[a-f0-9-]+/, { timeout: 5000 });

    // ステータス更新セクションが表示される
    await expect(page.locator('[data-testid="status-select"]')).toBeVisible({ timeout: 0 });

    // confirmed を選択してステータス更新
    await page.locator('[data-testid="status-select"]').selectOption('confirmed');
    await page.getByRole('button', { name: /ステータス更新/ }).click();

    // 確認ダイアログが表示される
    await expect(page.locator('[data-testid="confirm-dialog"]')).toBeVisible({ timeout: 5000 });
    // 「更新する」をクリック
    await page.locator('[data-testid="confirm-button"]').click();
    await page.waitForLoadState('networkidle');

    // ステータスが「確定済み」に更新される
    await expect(page.locator('[data-testid="status-badge"]').first()).toContainText('確定済み', { timeout: 5000 });
  });

  test('AC-8: delivered からのステータス変更不可', async ({ page }) => {
    // buyer で注文を作成
    await loginAsBuyer(page);
    await createOrderAsBuyer(page);

    // red-lint-disable E1 — /logout はクライアントリダイレクトのため networkidle 到達不可
    await page.goto('/logout');
    await page.waitForURL(/\/login/, { timeout: 5000 });
    await loginAsAdmin(page);

    await page.goto('/admin/orders');
    await page.waitForLoadState('networkidle');

    // 注文詳細へ遷移
    await page.getByRole('button', { name: /詳細/ }).first().click();
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/\/admin\/orders\/[a-f0-9-]+/, { timeout: 5000 });

    // pending → confirmed → shipped → delivered まで遷移
    // pending → confirmed
    await page.locator('[data-testid="status-select"]').selectOption('confirmed');
    await page.getByRole('button', { name: /ステータス更新/ }).click();
    await expect(page.locator('[data-testid="confirm-dialog"]')).toBeVisible({ timeout: 5000 });
    await page.locator('[data-testid="confirm-button"]').click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-testid="status-badge"]').first()).toContainText('確定済み', { timeout: 5000 });

    // confirmed → shipped
    await page.locator('[data-testid="status-select"]').selectOption('shipped');
    await page.getByRole('button', { name: /ステータス更新/ }).click();
    await expect(page.locator('[data-testid="confirm-dialog"]')).toBeVisible({ timeout: 5000 });
    await page.locator('[data-testid="confirm-button"]').click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-testid="status-badge"]').first()).toContainText('発送済み', { timeout: 5000 });

    // shipped → delivered
    await page.locator('[data-testid="status-select"]').selectOption('delivered');
    await page.getByRole('button', { name: /ステータス更新/ }).click();
    await expect(page.locator('[data-testid="confirm-dialog"]')).toBeVisible({ timeout: 5000 });
    await page.locator('[data-testid="confirm-button"]').click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-testid="status-badge"]').first()).toContainText('配達完了', { timeout: 5000 });

    // delivered: ステータス更新セクションが非表示
    await expect(page.locator('[data-testid="status-select"]')).toHaveCount(0, { timeout: 0 });
  });
});
