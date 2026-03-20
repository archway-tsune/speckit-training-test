import { describe, it, expect, beforeEach } from 'vitest';
import { validateE2eNoApiRequest } from '../../../../scripts/red-lint-rules';

describe('validateE2eNoApiRequest', () => {
  let filePath: string;

  beforeEach(() => {
    filePath = 'tests/e2e/product-us1.spec.ts';
  });

  it('page.request.post() が使用されている場合は E4 エラーを返す', () => {
    const content = `test('example', async ({ page }) => {
  const response = await page.request.post('/api/auth/login', {
    data: { email: 'admin@example.com' },
  });
});`;
    const errors = validateE2eNoApiRequest(content, filePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('E4');
    expect(errors[0]).toContain('page.request');
  });

  it('エラーメッセージにタイムアウト対処フローが含まれる', () => {
    const content = `test('example', async ({ page }) => {
  await page.request.post('/api/auth/login');
});`;
    const errors = validateE2eNoApiRequest(content, filePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('waitFor');
    expect(errors[0]).toContain('warmup');
    expect(errors[0]).toContain('timeout');
  });

  it('全 7 メソッドをそれぞれ検出する', () => {
    const methods = ['post', 'get', 'put', 'delete', 'fetch', 'patch', 'head'];
    for (const method of methods) {
      const content = `test('example', async ({ page }) => {
  await page.request.${method}('/api/test');
});`;
      const errors = validateE2eNoApiRequest(content, filePath);
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain('E4');
    }
  });

  it('page.request の呼び出しがない場合はエラーなし', () => {
    const content = `test('example', async ({ page }) => {
  await page.goto('/admin');
  await page.waitForLoadState('networkidle');
  await page.locator('#email').fill('admin@example.com');
});`;
    const errors = validateE2eNoApiRequest(content, filePath);
    expect(errors).toHaveLength(0);
  });

  it('非 E2E ファイルには適用しない', () => {
    const content = `test('example', async () => {
  await page.request.post('/api/test');
});`;
    const errors = validateE2eNoApiRequest(content, 'tests/unit/domains/orders/us1/test.test.ts');
    expect(errors).toHaveLength(0);
  });

  it('複数行の違反で各行ごとにエラーを報告する', () => {
    const content = `test('example', async ({ page }) => {
  await page.request.post('/api/auth/login');
  await page.request.get('/api/products');
  await page.request.delete('/api/cart/1');
});`;
    const errors = validateE2eNoApiRequest(content, filePath);
    expect(errors).toHaveLength(3);
    expect(errors[0]).toContain('E4');
    expect(errors[1]).toContain('E4');
    expect(errors[2]).toContain('E4');
  });

  it('エラーメッセージにファイルパスと行番号が含まれる', () => {
    const content = `test('example', async ({ page }) => {
  await page.request.post('/api/test');
});`;
    const errors = validateE2eNoApiRequest(content, filePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(filePath);
    expect(errors[0]).toMatch(/:\d+/);
  });

  it('red-lint-disable E4 コメントで抑制される', () => {
    const content = `test('example', async ({ page }) => {
  // red-lint-disable E4 — APIレスポンスのステータスコード検証が目的
  await page.request.post('/api/health');
});`;
    const errors = validateE2eNoApiRequest(content, filePath);
    expect(errors).toHaveLength(0);
  });

  it('抑制コメントと対象行の間に空行があっても抑制が適用される', () => {
    const content = `test('example', async ({ page }) => {
  // red-lint-disable E4 — 理由

  await page.request.post('/api/health');
});`;
    const errors = validateE2eNoApiRequest(content, filePath);
    expect(errors).toHaveLength(0);
  });

  it('行コメント内の page.request.post は検出しない', () => {
    const content = `test('example', async ({ page }) => {
  // await page.request.post('/api/auth/login');
  await page.goto('/admin/login');
  await page.waitForLoadState('networkidle');
});`;
    const errors = validateE2eNoApiRequest(content, filePath);
    expect(errors).toHaveLength(0);
  });

  it('ブロックコメント内の page.request.get は検出しない', () => {
    const content = `test('example', async ({ page }) => {
  /* await page.request.get('/api/products'); */
  await page.goto('/catalog');
  await page.waitForLoadState('networkidle');
});`;
    const errors = validateE2eNoApiRequest(content, filePath);
    expect(errors).toHaveLength(0);
  });
});
