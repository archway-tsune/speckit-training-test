/** US3: カート内商品の数量変更 — updateCartItem ユースケース単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { CartRepository, ProductFetcher, Cart, CartItem } from '@/contracts/cart';
import { updateCartItem, type CartContext } from '@/domains/cart/api';

function createMockRepository(): CartRepository {
  return {
    findByUserId: vi.fn(),
    create: vi.fn(),
    addItem: vi.fn(),
    updateItemQuantity: vi.fn(),
    removeItem: vi.fn(),
  };
}

function createMockProductFetcher(): ProductFetcher {
  return {
    findById: vi.fn(),
  };
}

function createMockSession() {
  return { userId: '550e8400-e29b-41d4-a716-446655440000', role: 'buyer' as const };
}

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

describe('updateCartItem — US3: カート内商品の数量変更', () => {
  let repository: CartRepository;
  let productFetcher: ProductFetcher;
  let context: CartContext;

  beforeEach(() => {
    repository = createMockRepository();
    productFetcher = createMockProductFetcher();
    context = { session: createMockSession(), repository, productFetcher };
  });

  describe('AC-1: 数量変更で小計・合計が再計算される', () => {
    it('Then: 数量を3に変更すると小計が3000円に更新される', async () => {
      const existingCart = createMockCart({
        items: [createMockCartItem({ price: 1000, quantity: 1 })],
        subtotal: 1000,
        tax: 100,
        total: 1100,
        itemCount: 1,
      });
      vi.mocked(repository.findByUserId).mockResolvedValue(existingCart);

      const product = { id: '550e8400-e29b-41d4-a716-446655440001', name: 'ミニマルTシャツ', price: 1000, imageUrl: 'https://picsum.photos/seed/tshirt/400/400', stock: 10 };
      vi.mocked(productFetcher.findById).mockResolvedValue(product);

      const updatedCart = createMockCart({
        items: [createMockCartItem({ price: 1000, quantity: 3 })],
        subtotal: 3000,
        tax: 300,
        total: 3300,
        itemCount: 3,
      });
      vi.mocked(repository.updateItemQuantity).mockResolvedValue(updatedCart);

      const result = await updateCartItem(
        { productId: '550e8400-e29b-41d4-a716-446655440001', quantity: 3 },
        context,
      );

      expect(result.items[0].quantity).toBe(3);
      expect(result.subtotal).toBe(3000);
      expect(result.tax).toBe(300);
      expect(result.total).toBe(3300);
    });
  });

  describe('AC-2: 在庫数を超える数量変更が拒否される', () => {
    it('Then: 在庫5の商品を数量6に変更するとエラーがスローされる', async () => {
      const existingCart = createMockCart({
        items: [createMockCartItem({ stock: 5, quantity: 1 })],
        subtotal: 1000,
        tax: 100,
        total: 1100,
        itemCount: 1,
      });
      vi.mocked(repository.findByUserId).mockResolvedValue(existingCart);

      const product = { id: '550e8400-e29b-41d4-a716-446655440001', name: 'ミニマルTシャツ', price: 1000, imageUrl: 'https://picsum.photos/seed/tshirt/400/400', stock: 5 };
      vi.mocked(productFetcher.findById).mockResolvedValue(product);

      await expect(
        updateCartItem(
          { productId: '550e8400-e29b-41d4-a716-446655440001', quantity: 6 },
          context,
        ),
      ).rejects.toThrow('在庫');
    });
  });

  describe('AC-3: 1〜99の範囲外の数量変更が拒否される', () => {
    it('Then: 数量0への変更がバリデーションエラーとなる', async () => {
      await expect(
        updateCartItem(
          { productId: '550e8400-e29b-41d4-a716-446655440001', quantity: 0 },
          context,
        ),
      ).rejects.toThrow('入力内容');
    });

    it('Then: 数量100への変更がバリデーションエラーとなる', async () => {
      await expect(
        updateCartItem(
          { productId: '550e8400-e29b-41d4-a716-446655440001', quantity: 100 },
          context,
        ),
      ).rejects.toThrow('入力内容');
    });
  });
});
