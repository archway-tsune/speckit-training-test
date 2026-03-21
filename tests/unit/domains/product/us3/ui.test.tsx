/** US3: 商品編集 — AdminProductForm（編集モード）UI 単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminProductForm, type AdminProductFormProps } from '@/domains/product/ui';
import type { Product } from '@/contracts/catalog';

const sampleProduct: Product = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'E2Eテスト商品',
  price: 3000,
  description: 'E2Eテスト用のデモ商品です。',
  imageUrl: 'https://picsum.photos/seed/test/400/400',
  stock: 10,
  status: 'published',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

function createDefaultProps(overrides: Partial<AdminProductFormProps> = {}): AdminProductFormProps {
  return {
    product: sampleProduct,
    onSubmit: vi.fn(),
    onCancel: vi.fn(),
    isSubmitting: false,
    error: null,
    ...overrides,
  };
}

describe('AdminProductForm（編集モード） — US3: 商品編集', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Given: 商品編集フォームが表示されている', () => {
    describe('When: 編集ページを開く（AC-1: プリロード）', () => {
      it('Then: 商品名がプリロードされる', () => {
        const props = createDefaultProps();
        render(<AdminProductForm {...props} />);
        expect(screen.getByLabelText(/商品名/)).toHaveValue('E2Eテスト商品');
      });

      it('Then: 価格がプリロードされる', () => {
        const props = createDefaultProps();
        render(<AdminProductForm {...props} />);
        expect(screen.getByLabelText(/価格/)).toHaveValue(3000);
      });

      it('Then: 説明がプリロードされる', () => {
        const props = createDefaultProps();
        render(<AdminProductForm {...props} />);
        expect(screen.getByLabelText(/説明/)).toHaveValue('E2Eテスト用のデモ商品です。');
      });

      it('Then: 画像URLがプリロードされる', () => {
        const props = createDefaultProps();
        render(<AdminProductForm {...props} />);
        expect(screen.getByLabelText(/画像URL/)).toHaveValue('https://picsum.photos/seed/test/400/400');
      });

      it('Then: 在庫数がプリロードされる', () => {
        const props = createDefaultProps();
        render(<AdminProductForm {...props} />);
        expect(screen.getByLabelText(/在庫数/)).toHaveValue(10);
      });

      it('Then: 見出しが「商品編集」と表示される', () => {
        const props = createDefaultProps();
        render(<AdminProductForm {...props} />);
        expect(screen.getByText('商品編集')).toBeInTheDocument();
      });

      it('Then: 保存ボタンが表示される', () => {
        const props = createDefaultProps();
        render(<AdminProductForm {...props} />);
        expect(screen.getByRole('button', { name: /保存/i })).toBeInTheDocument();
      });
    });

    describe('When: 価格を変更して保存ボタンをクリックする（AC-2）', () => {
      it('Then: onSubmit が変更後のデータで呼ばれる', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();
        const props = createDefaultProps({ onSubmit });
        render(<AdminProductForm {...props} />);
        const priceInput = screen.getByLabelText(/価格/);
        await user.clear(priceInput);
        await user.type(priceInput, '2000');
        await user.click(screen.getByRole('button', { name: /保存/i }));
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({ price: 2000 })
        );
      });
    });

    describe('When: キャンセルボタンをクリックする（AC-4）', () => {
      it('Then: onCancel コールバックが呼ばれる', async () => {
        const user = userEvent.setup();
        const onCancel = vi.fn();
        const props = createDefaultProps({ onCancel });
        render(<AdminProductForm {...props} />);
        await user.click(screen.getByRole('button', { name: /キャンセル/i }));
        expect(onCancel).toHaveBeenCalled();
      });
    });

    describe('When: エラーが発生している（AC-3）', () => {
      it('Then: エラーメッセージが表示される', () => {
        const props = createDefaultProps({ error: '商品名を入力してください' });
        render(<AdminProductForm {...props} />);
        expect(screen.getByText('商品名を入力してください')).toBeInTheDocument();
      });
    });
  });
});
