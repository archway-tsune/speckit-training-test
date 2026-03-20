import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';

const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: vi.fn() }),
  usePathname: () => '/admin/products',
}));

import { AdminLayout } from '@/components/layouts/AdminLayout';

describe('AdminLayout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  it('Given 認証ページ, When レンダリング, Then children をそのまま表示する', async () => {
    // authPathPattern で現在のパス (/admin/products) をマッチさせて認証ページ扱いにする
    render(
      <AdminLayout authPathPattern={/\/products$/}>
        <div>ログインフォーム</div>
      </AdminLayout>
    );

    expect(screen.getByText('ログインフォーム')).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('Given セッションあり + admin ロール, When 初期化, Then サイドバーとコンテンツを表示する', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: { userId: 'a1', role: 'admin', name: '管理者' },
      }),
    });

    render(
      <AdminLayout
        navLinks={[
          { href: '/admin/products', label: '商品管理' },
          { href: '/admin/orders', label: '注文管理' },
        ]}
      >
        <div>管理コンテンツ</div>
      </AdminLayout>
    );

    await waitFor(() => {
      expect(screen.getByText('管理コンテンツ')).toBeInTheDocument();
    });

    expect(screen.getByText('管理画面')).toBeInTheDocument();
    expect(screen.getByText('管理者')).toBeInTheDocument();
    expect(screen.getByText('商品管理')).toBeInTheDocument();
    expect(screen.getByText('注文管理')).toBeInTheDocument();
    expect(screen.getByText('ログアウト')).toBeInTheDocument();
  });

  it('Given セッションあり + admin 以外のロール, When 初期化, Then アクセス拒否を表示する', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: { userId: 'u1', role: 'buyer', name: '購入者' },
      }),
    });

    render(
      <AdminLayout>
        <div>管理コンテンツ</div>
      </AdminLayout>
    );

    await waitFor(() => {
      expect(screen.getByText('権限がありません')).toBeInTheDocument();
    });

    expect(screen.getByText('ログインページへ')).toBeInTheDocument();
    expect(screen.queryByText('管理コンテンツ')).not.toBeInTheDocument();
  });

  it('Given セッションなし, When 初期化, Then ログインページにリダイレクトする', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: false }),
    });

    render(
      <AdminLayout>
        <div>管理コンテンツ</div>
      </AdminLayout>
    );

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        '/admin/login?callbackUrl=%2Fadmin%2Fproducts'
      );
    });
  });

  it('Given fetch エラー, When 初期化, Then ログインページにリダイレクトする', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('Network error')
    );

    render(
      <AdminLayout>
        <div>管理コンテンツ</div>
      </AdminLayout>
    );

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        '/admin/login?callbackUrl=%2Fadmin%2Fproducts'
      );
    });
  });

  it('Given HTTP エラー, When 初期化, Then ログインページにリダイレクトする', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: false,
      status: 500,
    });

    render(
      <AdminLayout>
        <div>管理コンテンツ</div>
      </AdminLayout>
    );

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        '/admin/login?callbackUrl=%2Fadmin%2Fproducts'
      );
    });
  });

  it('Given カスタム siteName, When レンダリング, Then カスタム名が表示される', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: { userId: 'a1', role: 'admin', name: '管理者' },
      }),
    });

    render(
      <AdminLayout siteName="EC管理">
        <div>コンテンツ</div>
      </AdminLayout>
    );

    await waitFor(() => {
      expect(screen.getByText('EC管理')).toBeInTheDocument();
    });
  });
});
