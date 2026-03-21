/** US1: 商品一覧表示とステータス変更 — AdminProductList UI 単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Product } from '@/contracts/catalog';
import { AdminProductList, type AdminProductListProps } from '@/domains/product/ui';

function createMockProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'E2Eテスト商品',
    price: 3000,
    description: 'E2Eテスト用のデモ商品です。',
    imageUrl: 'https://picsum.photos/seed/test/400/400',
    stock: 10,
    status: 'published',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
}

function createDefaultProps(overrides: Partial<AdminProductListProps> = {}): AdminProductListProps {
  return {
    products: [
      createMockProduct(),
      createMockProduct({ id: '550e8400-e29b-41d4-a716-446655440001', name: 'ミニマルTシャツ', price: 4980, stock: 25 }),
    ],
    pagination: { page: 1, limit: 20, total: 2, totalPages: 1 },
    onStatusChange: vi.fn(),
    onDelete: vi.fn(),
    onEdit: vi.fn(),
    onPageChange: vi.fn(),
    onNewProduct: vi.fn(),
    ...overrides,
  };
}

describe('AdminProductList — US1: 商品一覧表示とステータス変更', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Given: 商品データが存在する', () => {
    describe('When: 一覧を表示する', () => {
      it('Then: 全商品がテーブル行として表示される', () => {
        const props = createDefaultProps();
        render(<AdminProductList {...props} />);
        expect(screen.getByText('E2Eテスト商品')).toBeInTheDocument();
        expect(screen.getByText('ミニマルTシャツ')).toBeInTheDocument();
      });

      it('Then: 各行に価格（税抜）が表示される', () => {
        const props = createDefaultProps();
        render(<AdminProductList {...props} />);
        expect(screen.getByText(/3,000/)).toBeInTheDocument();
        expect(screen.getByText(/4,980/)).toBeInTheDocument();
      });

      it('Then: 各行に在庫数が表示される', () => {
        const props = createDefaultProps();
        render(<AdminProductList {...props} />);
        expect(screen.getByText('10')).toBeInTheDocument();
        expect(screen.getByText('25')).toBeInTheDocument();
      });

      it('Then: 各行にステータスドロップダウンが表示される', () => {
        const props = createDefaultProps();
        render(<AdminProductList {...props} />);
        const selects = screen.getAllByRole('combobox');
        expect(selects.length).toBeGreaterThanOrEqual(2);
      });
    });
  });

  describe('Given: ステータスドロップダウン', () => {
    describe('When: ステータスを変更する', () => {
      it('Then: onStatusChange コールバックが呼ばれる', async () => {
        const user = userEvent.setup();
        const onStatusChange = vi.fn();
        const props = createDefaultProps({ onStatusChange });
        render(<AdminProductList {...props} />);
        const selects = screen.getAllByRole('combobox');
        await user.selectOptions(selects[0], 'archived');
        expect(onStatusChange).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440000', 'archived');
      });
    });
  });

  describe('Given: 新規登録ボタン', () => {
    describe('When: 新規登録ボタンをクリックする', () => {
      it('Then: onNewProduct コールバックが呼ばれる', async () => {
        const user = userEvent.setup();
        const onNewProduct = vi.fn();
        const props = createDefaultProps({ onNewProduct });
        render(<AdminProductList {...props} />);
        await user.click(screen.getByRole('button', { name: /新規登録/i }));
        expect(onNewProduct).toHaveBeenCalled();
      });
    });
  });

  describe('Given: 編集リンク', () => {
    describe('When: 編集リンクをクリックする', () => {
      it('Then: onEdit コールバックが商品IDで呼ばれる', async () => {
        const user = userEvent.setup();
        const onEdit = vi.fn();
        const props = createDefaultProps({ onEdit });
        render(<AdminProductList {...props} />);
        const editButtons = screen.getAllByRole('button', { name: /編集/i });
        await user.click(editButtons[0]);
        expect(onEdit).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440000');
      });
    });
  });

  describe('Given: ページネーションが複数ページ', () => {
    describe('When: 次ページボタンをクリックする', () => {
      it('Then: onPageChange コールバックが呼ばれる', async () => {
        const user = userEvent.setup();
        const onPageChange = vi.fn();
        const props = createDefaultProps({
          pagination: { page: 1, limit: 20, total: 40, totalPages: 2 },
          onPageChange,
        });
        render(<AdminProductList {...props} />);
        await user.click(screen.getByTestId('pagination-next'));
        expect(onPageChange).toHaveBeenCalledWith(2);
      });
    });
  });
});
