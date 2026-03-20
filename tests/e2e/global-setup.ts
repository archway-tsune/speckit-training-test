/**
 * Playwright globalSetup: Next.js dev モードのコールドスタート対策
 *
 * dev モードでは最初のリクエスト時にルートのコンパイルが発生し、
 * テストの --timeout（Red: 10s）を超える場合がある。
 * テスト実行前に主要ルートへ HTTP リクエストを送りコンパイルを完了させる。
 */
export default async function globalSetup() {
  const base = process.env.BASE_URL || 'http://localhost:3099';

  const warmupRoutes = [
    // 認証関連（ログインフローで使用）
    { url: `${base}/api/auth/session`, method: 'GET' },
    { url: `${base}/api/auth/login`, method: 'GET' },
    { url: `${base}/admin/login`, method: 'GET' },
    // admin 側（ログイン後リダイレクト先）
    { url: `${base}/admin`, method: 'GET' },
    { url: `${base}/admin/products`, method: 'GET' },
    { url: `${base}/admin/products/new`, method: 'GET' },
    { url: `${base}/api/products`, method: 'GET' },
    // buyer 側
    { url: `${base}/`, method: 'GET' },
  ];

  for (const route of warmupRoutes) {
    try {
      await fetch(route.url, { method: route.method });
    } catch {
      // サーバー未起動の場合は無視（webServer 設定で起動待ち中の可能性）
    }
  }
}
