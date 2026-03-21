/** US3: カート内商品の数量変更 — CartView UI 単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CartView } from '@/domains/cart/ui';
import type { Cart, CartItem } from '@/contracts/cart';

const NOW = new Date('2024-01-01');

function createMockCart(overrides: Partial<Cart> = {}): Cart {
  return {
    id: '550e8400-e29b-41d4-a716-446655440099',
    userId: '550e8400-e29b-41d4-a716-446655440000',
    items: [],
    subtotal: 0,
    tax: 0,
    total: 0,
    itemCount: 0,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function createMockCartItem(overrides: Partial<CartItem> = {}): CartItem {
  return {
    productId: '550e8400-e29b-41d4-a716-446655440001',
    productName: 'ミニマルTシャツ',
    price: 1000,
    imageUrl: 'https://picsum.photos/seed/tshirt/400/400',
    stock: 10,
    quantity: 1,
    addedAt: NOW,
    ...overrides,
  };
}

describe('CartView — US3: 数量変更', () => {
  let onUpdateQuantity: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    onUpdateQuantity = vi.fn();
  });

  describe('AC-1: 数量変更で QuantitySelector が動作し onUpdateQuantity が呼ばれる', () => {
    it('Then: QuantitySelector のインクリメントボタンクリックで onUpdateQuantity が新しい数量で呼ばれる', () => {
      const cart = createMockCart({
        items: [createMockCartItem({ quantity: 1, stock: 10 })],
        subtotal: 1000,
        tax: 100,
        total: 1100,
        itemCount: 1,
      });
      render(<CartView cart={cart} onUpdateQuantity={onUpdateQuantity} />);

      const incrementButton = screen.getByTestId('quantity-increment');
      fireEvent.click(incrementButton);

      expect(onUpdateQuantity).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440001', 2);
    });

    it('Then: QuantitySelector のデクリメントボタンクリックで数量が減少する', () => {
      const cart = createMockCart({
        items: [createMockCartItem({ quantity: 3, stock: 10 })],
        subtotal: 3000,
        tax: 300,
        total: 3300,
        itemCount: 3,
      });
      render(<CartView cart={cart} onUpdateQuantity={onUpdateQuantity} />);

      const decrementButton = screen.getByTestId('quantity-decrement');
      fireEvent.click(decrementButton);

      expect(onUpdateQuantity).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440001', 2);
    });
  });

  describe('AC-2: 在庫上限で QuantitySelector が制御される', () => {
    it('Then: 数量が在庫数と同じ場合、インクリメントボタンが無効化される', () => {
      const cart = createMockCart({
        items: [createMockCartItem({ quantity: 5, stock: 5 })],
        subtotal: 5000,
        tax: 500,
        total: 5500,
        itemCount: 5,
      });
      render(<CartView cart={cart} onUpdateQuantity={onUpdateQuantity} />);

      const incrementButton = screen.getByTestId('quantity-increment');
      expect(incrementButton).toBeDisabled();
    });
  });

  describe('AC-3: 数量1でデクリメント無効', () => {
    it('Then: 数量が1の場合、デクリメントボタンが無効化される', () => {
      const cart = createMockCart({
        items: [createMockCartItem({ quantity: 1, stock: 10 })],
        subtotal: 1000,
        tax: 100,
        total: 1100,
        itemCount: 1,
      });
      render(<CartView cart={cart} onUpdateQuantity={onUpdateQuantity} />);

      const decrementButton = screen.getByTestId('quantity-decrement');
      expect(decrementButton).toBeDisabled();
    });
  });
});
