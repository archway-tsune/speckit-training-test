/** US1: 商品一覧表示 — ProductList UI 単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductList } from '@/domains/catalog/ui';
import type { Product } from '@/contracts/catalog';

function createMockProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'テスト商品',
    price: 1000,
    description: '商品の説明',
    imageUrl: 'https://picsum.photos/seed/test/400/400',
    stock: 10,
    status: 'published',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
}

describe('ProductList — US1: 商品一覧表示', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('AC-1: 商品カード表示', () => {
    it('Then: 5件の商品カードが表示される', () => {
      const products = Array.from({ length: 5 }, (_, i) =>
        createMockProduct({ id: `550e8400-e29b-41d4-a716-44665544000${i}`, name: `商品${i + 1}` })
      );
      render(
        <ProductList
          products={products}
          pagination={{ page: 1, limit: 12, total: 5, totalPages: 1 }}
        />
      );
      expect(screen.getAllByTestId('product-card')).toHaveLength(5);
    });

    it('Then: 各カードに商品名が含まれる', () => {
      const products = [createMockProduct({ name: 'ミニマルTシャツ' })];
      render(
        <ProductList
          products={products}
          pagination={{ page: 1, limit: 12, total: 1, totalPages: 1 }}
        />
      );
      expect(screen.getByText('ミニマルTシャツ')).toBeInTheDocument();
    });

    it('Then: 各カードに価格が含まれる', () => {
      const products = [createMockProduct({ price: 4980 })];
      render(
        <ProductList
          products={products}
          pagination={{ page: 1, limit: 12, total: 1, totalPages: 1 }}
        />
      );
      expect(screen.getByText('¥4,980')).toBeInTheDocument();
    });

    it('Then: 各カードに商品詳細へのリンクがある', () => {
      const products = [createMockProduct({ id: '550e8400-e29b-41d4-a716-446655440001' })];
      render(
        <ProductList
          products={products}
          pagination={{ page: 1, limit: 12, total: 1, totalPages: 1 }}
        />
      );
      const link = screen.getByRole('link');
      expect(link).toHaveAttribute('href', '/catalog/550e8400-e29b-41d4-a716-446655440001');
    });
  });

  describe('AC-2: ページネーション表示', () => {
    it('Then: 12件超でページネーションが表示される', () => {
      const products = Array.from({ length: 12 }, (_, i) =>
        createMockProduct({ id: `550e8400-e29b-41d4-a716-44665544000${i}`, name: `商品${i + 1}` })
      );
      render(
        <ProductList
          products={products}
          pagination={{ page: 1, limit: 12, total: 15, totalPages: 2 }}
        />
      );
      expect(screen.getByTestId('pagination-info')).toHaveTextContent('全15件');
      expect(screen.getByTestId('pagination-next')).toBeEnabled();
    });

    it('Then: 12件以下でページネーションが非表示', () => {
      const products = [createMockProduct()];
      render(
        <ProductList
          products={products}
          pagination={{ page: 1, limit: 12, total: 5, totalPages: 1 }}
        />
      );
      expect(screen.queryByTestId('pagination-info')).not.toBeInTheDocument();
    });
  });

  describe('AC-3: ページ送り', () => {
    it('Then: 次へボタンクリックで onPageChange が呼ばれる', async () => {
      const user = userEvent.setup();
      const onPageChange = vi.fn();
      const products = [createMockProduct()];
      render(
        <ProductList
          products={products}
          pagination={{ page: 1, limit: 12, total: 15, totalPages: 2 }}
          onPageChange={onPageChange}
        />
      );
      await user.click(screen.getByTestId('pagination-next'));
      expect(onPageChange).toHaveBeenCalledWith(2);
    });
  });

  describe('AC-4: 在庫切れ表示', () => {
    it('Then: 在庫0の商品に「在庫切れ」バッジが表示される', () => {
      const products = [createMockProduct({ stock: 0 })];
      render(
        <ProductList
          products={products}
          pagination={{ page: 1, limit: 12, total: 1, totalPages: 1 }}
        />
      );
      expect(screen.getByTestId('status-badge')).toHaveTextContent('在庫切れ');
    });

    it('Then: 在庫がある商品には「在庫切れ」バッジが表示されない', () => {
      const products = [createMockProduct({ stock: 10 })];
      render(
        <ProductList
          products={products}
          pagination={{ page: 1, limit: 12, total: 1, totalPages: 1 }}
        />
      );
      expect(screen.queryByTestId('status-badge')).not.toBeInTheDocument();
    });
  });

  describe('AC-5: 空状態', () => {
    it('Then: 商品0件で「商品がありません」が表示される', () => {
      render(
        <ProductList
          products={[]}
          pagination={{ page: 1, limit: 12, total: 0, totalPages: 0 }}
        />
      );
      expect(screen.getByText('商品がありません')).toBeInTheDocument();
    });
  });
});
