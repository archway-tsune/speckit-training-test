/** 設定ファイルの構造検証テスト、動的 import による設定読み込み、配列エクスポートの型構造・必須エントリ存在確認パターン */
import { describe, test, expect, beforeEach } from 'vitest';

describe('ナビゲーション設定ファイル（サンプル）', () => {
  beforeEach(() => {
    // 各テスト前にモジュールキャッシュをクリア
  });

  describe('サンプル buyer nav.ts', () => {
    test('buyerNavLinks が NavLink[] 型の配列をエクスポートする', async () => {
      const { buyerNavLinks } = await import('@/app/(samples)/sample/(buyer)/nav');
      expect(Array.isArray(buyerNavLinks)).toBe(true);
      expect(buyerNavLinks.length).toBeGreaterThan(0);
    });

    test('各 NavLink の href が / で始まる', async () => {
      const { buyerNavLinks } = await import('@/app/(samples)/sample/(buyer)/nav');
      for (const link of buyerNavLinks) {
        expect(link.href).toMatch(/^\//);
      }
    });

    test('各 NavLink の label が空文字でない', async () => {
      const { buyerNavLinks } = await import('@/app/(samples)/sample/(buyer)/nav');
      for (const link of buyerNavLinks) {
        expect(link.label).not.toBe('');
      }
    });

    test('商品一覧・カート・注文履歴のリンクを含む', async () => {
      const { buyerNavLinks } = await import('@/app/(samples)/sample/(buyer)/nav');
      const labels = buyerNavLinks.map((l: { label: string }) => l.label);
      expect(labels).toContain('商品一覧');
      expect(labels).toContain('カート');
      expect(labels).toContain('注文履歴');
    });
  });

  describe('サンプル admin nav.ts', () => {
    test('adminNavLinks が NavLink[] 型の配列をエクスポートする', async () => {
      const { adminNavLinks } = await import('@/app/(samples)/sample/admin/nav');
      expect(Array.isArray(adminNavLinks)).toBe(true);
      expect(adminNavLinks.length).toBeGreaterThan(0);
    });

    test('各 NavLink の href が / で始まる', async () => {
      const { adminNavLinks } = await import('@/app/(samples)/sample/admin/nav');
      for (const link of adminNavLinks) {
        expect(link.href).toMatch(/^\//);
      }
    });

    test('各 NavLink の label が空文字でない', async () => {
      const { adminNavLinks } = await import('@/app/(samples)/sample/admin/nav');
      for (const link of adminNavLinks) {
        expect(link.label).not.toBe('');
      }
    });

    test('ダッシュボード・商品管理・注文管理のリンクを含む', async () => {
      const { adminNavLinks } = await import('@/app/(samples)/sample/admin/nav');
      const labels = adminNavLinks.map((l: { label: string }) => l.label);
      expect(labels).toContain('ダッシュボード');
      expect(labels).toContain('商品管理');
      expect(labels).toContain('注文管理');
    });
  });
});
