/** US4: アクセス制御とリダイレクト — E2E テスト */
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ request }) => {
  await request.post('/api/test/reset');
});

test.describe('アクセス制御とリダイレクト — US4', () => {
  test('AC-1: 未ログインでチェックアウト画面にアクセスするとログインページにリダイレクトされる', async ({ page }) => {
    await page.goto('/checkout');
    await page.waitForLoadState('networkidle');

    // ログインページにリダイレクトされる
    await expect(page).toHaveURL(/\/login/, { timeout: 5000 });
  });

  test('AC-2: 未ログインで注文履歴画面にアクセスするとログインページにリダイレクトされる', async ({ page }) => {
    await page.goto('/orders');
    await page.waitForLoadState('networkidle');

    // ログインページにリダイレクトされる
    await expect(page).toHaveURL(/\/login/, { timeout: 5000 });
  });

  test('AC-3: リダイレクト後ログインすると元のページに復帰する', async ({ page }) => {
    // 未ログインで注文履歴にアクセス → ログインページへリダイレクト
    await page.goto('/orders');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/\/login/, { timeout: 5000 });

    // ログインする
    await page.locator('#email').fill('buyer@example.com');
    await page.locator('#password').fill('demo');
    await page.getByRole('button', { name: /ログイン/ }).click();

    // 元のページ（/orders）に復帰する
    await expect(page).toHaveURL(/\/orders/, { timeout: 5000 });
  });

  test('AC-4: 購入者で管理者注文管理画面にアクセスするとアクセスが拒否される', async ({ page }) => {
    // buyer でログイン
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    await page.locator('#email').fill('buyer@example.com');
    await page.locator('#password').fill('demo');
    await page.getByRole('button', { name: /ログイン/ }).click();
    await page.waitForURL(/\/catalog/);
    await page.waitForLoadState('networkidle');

    // 管理者注文管理ページにアクセス
    await page.goto('/admin/orders');
    await page.waitForLoadState('networkidle');

    // middleware がアクセスを拒否し管理者ログインページにリダイレクト
    await expect(page).toHaveURL(/\/admin\/login/, { timeout: 5000 });
    // 管理者ログインページが表示される（buyer のアクセスが拒否された）
    await expect(page.getByRole('heading', { name: '管理者ログイン' })).toBeVisible({ timeout: 0 });
  });
});
