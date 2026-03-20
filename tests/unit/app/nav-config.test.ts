/**
 * ナビゲーション設定ファイルの単体テスト（本番）
 *
 * テスト対象:
 * - src/app/(buyer)/nav.ts — 本番 buyer ナビ
 * - src/app/admin/nav.ts — 本番 admin ナビ
 *
 * エントリの数は検証しない（ドメイン実装で追加されるため）。
 * NavLink[] 型の構造（href が / 始まり、label が空でない）のみ検証する。
 */
import { describe, test, expect, beforeEach } from 'vitest';

describe('ナビゲーション設定ファイル（本番）', () => {
  beforeEach(() => {
    // 各テスト前にモジュールキャッシュをクリア
  });

  describe('本番 buyer nav.ts', () => {
    test('buyerNavLinks が NavLink[] 型の配列をエクスポートする', async () => {
      const { buyerNavLinks } = await import('@/app/(buyer)/nav');
      expect(Array.isArray(buyerNavLinks)).toBe(true);
    });

    test('各 NavLink の href が / で始まる', async () => {
      const { buyerNavLinks } = await import('@/app/(buyer)/nav');
      for (const link of buyerNavLinks) {
        expect(link.href).toMatch(/^\//);
      }
    });

    test('各 NavLink の label が空文字でない', async () => {
      const { buyerNavLinks } = await import('@/app/(buyer)/nav');
      for (const link of buyerNavLinks) {
        expect(link.label).not.toBe('');
      }
    });
  });

  describe('本番 admin nav.ts', () => {
    test('adminNavLinks が NavLink[] 型の配列をエクスポートする', async () => {
      const { adminNavLinks } = await import('@/app/admin/nav');
      expect(Array.isArray(adminNavLinks)).toBe(true);
    });

    test('各 NavLink の href が / で始まる', async () => {
      const { adminNavLinks } = await import('@/app/admin/nav');
      for (const link of adminNavLinks) {
        expect(link.href).toMatch(/^\//);
      }
    });

    test('各 NavLink の label が空文字でない', async () => {
      const { adminNavLinks } = await import('@/app/admin/nav');
      for (const link of adminNavLinks) {
        expect(link.label).not.toBe('');
      }
    });
  });
});
