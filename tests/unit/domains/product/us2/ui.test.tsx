/** US2: 商品新規登録 — AdminProductForm UI 単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminProductForm, type AdminProductFormProps } from '@/domains/product/ui';

function createDefaultProps(overrides: Partial<AdminProductFormProps> = {}): AdminProductFormProps {
  return {
    onSubmit: vi.fn(),
    onCancel: vi.fn(),
    isSubmitting: false,
    error: null,
    ...overrides,
  };
}

describe('AdminProductForm（登録モード） — US2: 商品新規登録', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Given: 商品登録フォームが表示されている', () => {
    describe('When: フォームを表示する', () => {
      it('Then: 商品名・価格の入力フィールドが表示される', () => {
        const props = createDefaultProps();
        render(<AdminProductForm {...props} />);
        expect(screen.getByLabelText(/商品名/)).toBeInTheDocument();
        expect(screen.getByLabelText(/価格/)).toBeInTheDocument();
      });

      it('Then: 説明・画像URL・在庫数の任意フィールドが表示される', () => {
        const props = createDefaultProps();
        render(<AdminProductForm {...props} />);
        expect(screen.getByLabelText(/説明/)).toBeInTheDocument();
        expect(screen.getByLabelText(/画像URL/)).toBeInTheDocument();
        expect(screen.getByLabelText(/在庫数/)).toBeInTheDocument();
      });

      it('Then: 登録ボタンとキャンセルボタンが表示される', () => {
        const props = createDefaultProps();
        render(<AdminProductForm {...props} />);
        expect(screen.getByRole('button', { name: /登録|保存/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /キャンセル/i })).toBeInTheDocument();
      });
    });

    describe('When: 必須項目を入力して登録ボタンをクリックする', () => {
      it('Then: onSubmit が商品データで呼ばれる', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();
        const props = createDefaultProps({ onSubmit });
        render(<AdminProductForm {...props} />);
        await user.type(screen.getByLabelText(/商品名/), 'テスト商品');
        await user.type(screen.getByLabelText(/価格/), '1000');
        await user.click(screen.getByRole('button', { name: /登録|保存/i }));
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({ name: 'テスト商品', price: 1000 })
        );
      });
    });

    describe('When: キャンセルボタンをクリックする', () => {
      it('Then: onCancel コールバックが呼ばれる', async () => {
        const user = userEvent.setup();
        const onCancel = vi.fn();
        const props = createDefaultProps({ onCancel });
        render(<AdminProductForm {...props} />);
        await user.click(screen.getByRole('button', { name: /キャンセル/i }));
        expect(onCancel).toHaveBeenCalled();
      });
    });

    describe('When: エラーが発生している', () => {
      it('Then: エラーメッセージが表示される', () => {
        const props = createDefaultProps({ error: '商品の登録に失敗しました' });
        render(<AdminProductForm {...props} />);
        expect(screen.getByText('商品の登録に失敗しました')).toBeInTheDocument();
      });
    });

    describe('When: 送信中の場合', () => {
      it('Then: 登録ボタンが無効化される', () => {
        const props = createDefaultProps({ isSubmitting: true });
        render(<AdminProductForm {...props} />);
        expect(screen.getByRole('button', { name: /送信中/i })).toBeDisabled();
      });
    });
  });
});
