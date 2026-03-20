import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

const mockPush = vi.fn();
const mockRefresh = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  useSearchParams: () => mockSearchParams,
}));

import { LogoutPage } from '@/components/pages/logout';

describe('LogoutPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockSearchParams = new URLSearchParams();
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('Given ログアウト成功, When マウント, Then 成功メッセージを表示しリダイレクトする', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
    });

    render(<LogoutPage redirectUrl="/catalog" redirectDelay={100} />);

    // 初期状態: ローディング
    expect(screen.getByText('ログアウト中...')).toBeInTheDocument();

    // 成功メッセージ
    await waitFor(() => {
      expect(screen.getByText('ログアウトしました')).toBeInTheDocument();
    });

    expect(global.fetch).toHaveBeenCalledWith('/api/auth/logout', {
      method: 'POST',
    });

    // リダイレクト
    await vi.advanceTimersByTimeAsync(200);
    expect(mockPush).toHaveBeenCalledWith('/catalog');
    expect(mockRefresh).toHaveBeenCalled();
  });

  it('Given callbackUrl あり, When ログアウト成功, Then callbackUrl にリダイレクトする', async () => {
    mockSearchParams = new URLSearchParams('callbackUrl=/orders');
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
    });

    render(<LogoutPage redirectDelay={100} />);

    await waitFor(() => {
      expect(screen.getByText('ログアウトしました')).toBeInTheDocument();
    });

    await vi.advanceTimersByTimeAsync(200);
    expect(mockPush).toHaveBeenCalledWith('/orders');
  });

  it('Given 不正な callbackUrl, When ログアウト成功, Then デフォルト redirectUrl にリダイレクトする', async () => {
    mockSearchParams = new URLSearchParams('callbackUrl=//evil.com');
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
    });

    render(<LogoutPage redirectUrl="/home" redirectDelay={100} />);

    await waitFor(() => {
      expect(screen.getByText('ログアウトしました')).toBeInTheDocument();
    });

    await vi.advanceTimersByTimeAsync(200);
    expect(mockPush).toHaveBeenCalledWith('/home');
  });

  it('Given ログアウト失敗（HTTP エラー）, When マウント, Then エラーメッセージを表示する', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: false,
      status: 500,
    });

    render(<LogoutPage />);

    await waitFor(() => {
      expect(screen.getByText('ログアウトに失敗しました')).toBeInTheDocument();
    });

    expect(screen.getByText('再試行')).toBeInTheDocument();
  });

  it('Given ログアウト失敗（ネットワークエラー）, When マウント, Then エラーメッセージを表示する', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('Network error')
    );

    render(<LogoutPage />);

    await waitFor(() => {
      expect(screen.getByText('ログアウトに失敗しました')).toBeInTheDocument();
    });
  });

  it('Given エラー状態, When 再試行クリック, Then ログアウトを再実行する', async () => {
    vi.useRealTimers();
    const user = userEvent.setup();

    (global.fetch as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({ ok: true });

    render(<LogoutPage />);

    await waitFor(() => {
      expect(screen.getByText('再試行')).toBeInTheDocument();
    });

    await user.click(screen.getByText('再試行'));

    await waitFor(() => {
      expect(screen.getByText('ログアウトしました')).toBeInTheDocument();
    });
  });

  it('Given カスタム props, When レンダリング, Then カスタムテキストが表示される', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
    });

    render(
      <LogoutPage
        title="サインアウト"
        message="サインアウトしました"
        loadingMessage="処理中..."
      />
    );

    expect(screen.getByText('サインアウト')).toBeInTheDocument();
    expect(screen.getByText('処理中...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('サインアウトしました')).toBeInTheDocument();
    });
  });
});
