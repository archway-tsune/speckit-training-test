/** US2: 商品詳細表示 — ProductDetail UI 単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductDetail } from '@/domains/catalog/ui';
import type { Product } from '@/contracts/catalog';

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

describe('ProductDetail — US2: 商品詳細表示', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('AC-1: 在庫のある公開中商品の詳細表示', () => {
    it('Then: 商品名が見出しとして表示される', () => {
      const product = createMockProduct();
      render(<ProductDetail product={product} onAddToCart={vi.fn()} onBack={vi.fn()} />);
      expect(screen.getByRole('heading', { name: 'E2Eテスト商品' })).toBeInTheDocument();
    });

    it('Then: 価格が表示される', () => {
      const product = createMockProduct();
      render(<ProductDetail product={product} onAddToCart={vi.fn()} onBack={vi.fn()} />);
      expect(screen.getByText('¥3,000')).toBeInTheDocument();
    });

    it('Then: 説明文が表示される', () => {
      const product = createMockProduct();
      render(<ProductDetail product={product} onAddToCart={vi.fn()} onBack={vi.fn()} />);
      expect(screen.getByText('E2Eテスト用のデモ商品です。')).toBeInTheDocument();
    });

    it('Then: 在庫数が表示される', () => {
      const product = createMockProduct({ stock: 10 });
      render(<ProductDetail product={product} onAddToCart={vi.fn()} onBack={vi.fn()} />);
      expect(screen.getByText('在庫数: 10')).toBeInTheDocument();
    });

    it('Then: 商品画像が表示される', () => {
      const product = createMockProduct();
      render(<ProductDetail product={product} onAddToCart={vi.fn()} onBack={vi.fn()} />);
      const img = screen.getByRole('img');
      expect(img.getAttribute('src')).toContain(encodeURIComponent(product.imageUrl!));
    });

    it('Then: 「カートに追加」ボタンが有効である', () => {
      const product = createMockProduct({ stock: 10 });
      render(<ProductDetail product={product} onAddToCart={vi.fn()} onBack={vi.fn()} />);
      const button = screen.getByRole('button', { name: /カートに追加/i });
      expect(button).toBeEnabled();
    });

    it('Then: 「カートに追加」ボタンクリックで onAddToCart が商品IDで呼ばれる', async () => {
      const user = userEvent.setup();
      const onAddToCart = vi.fn();
      const product = createMockProduct();
      render(<ProductDetail product={product} onAddToCart={onAddToCart} onBack={vi.fn()} />);
      await user.click(screen.getByRole('button', { name: /カートに追加/i }));
      expect(onAddToCart).toHaveBeenCalledWith(product.id);
    });
  });

  describe('AC-2: 在庫切れ商品の詳細表示', () => {
    it('Then: 商品情報（商品名・価格・在庫数）が表示される', () => {
      const product = createMockProduct({ stock: 0, name: 'ウールニット', price: 15800 });
      render(<ProductDetail product={product} onAddToCart={vi.fn()} onBack={vi.fn()} />);
      expect(screen.getByRole('heading', { name: 'ウールニット' })).toBeInTheDocument();
      expect(screen.getByText('¥15,800')).toBeInTheDocument();
      expect(screen.getByText('在庫数: 0')).toBeInTheDocument();
    });

    it('Then: 「カートに追加」ボタンが無効化されている', () => {
      const product = createMockProduct({ stock: 0 });
      render(<ProductDetail product={product} onAddToCart={vi.fn()} onBack={vi.fn()} />);
      const button = screen.getByRole('button', { name: /カートに追加/i });
      expect(button).toBeDisabled();
    });
  });

  describe('AC-3: 画像未設定商品のプレースホルダー表示', () => {
    it('Then: プレースホルダー画像が表示される', () => {
      const product = createMockProduct({ imageUrl: undefined });
      render(<ProductDetail product={product} onAddToCart={vi.fn()} onBack={vi.fn()} />);
      expect(screen.getByTestId('image-placeholder')).toBeInTheDocument();
    });
  });

  describe('AC-4: 戻るナビゲーション', () => {
    it('Then: 「戻る」ボタンが表示される', () => {
      const product = createMockProduct();
      render(<ProductDetail product={product} onAddToCart={vi.fn()} onBack={vi.fn()} />);
      expect(screen.getByRole('button', { name: /戻る/i })).toBeInTheDocument();
    });

    it('Then: 「戻る」ボタンクリックで onBack コールバックが呼ばれる', async () => {
      const user = userEvent.setup();
      const onBack = vi.fn();
      const product = createMockProduct();
      render(<ProductDetail product={product} onAddToCart={vi.fn()} onBack={onBack} />);
      await user.click(screen.getByRole('button', { name: /戻る/i }));
      expect(onBack).toHaveBeenCalled();
    });
  });

  describe('AC-5: 商品が見つからない場合', () => {
    it('Then: 「商品が見つかりません」メッセージが表示される', () => {
      render(<ProductDetail onAddToCart={vi.fn()} onBack={vi.fn()} />);
      expect(screen.getByText('商品が見つかりません')).toBeInTheDocument();
    });
  });
});
