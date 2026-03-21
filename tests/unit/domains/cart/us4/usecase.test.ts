/** US4: カートから商品を削除 — removeFromCart ユースケース単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { CartRepository, ProductFetcher, Cart, CartItem } from '@/contracts/cart';
import { removeFromCart, type CartContext } from '@/domains/cart/api';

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
    price: 4980,
    imageUrl: 'https://picsum.photos/seed/tshirt/400/400',
    stock: 25,
    quantity: 1,
    addedAt: NOW,
    ...overrides,
  };
}

describe('removeFromCart — US4: カートから商品を削除', () => {
  let repository: CartRepository;
  let productFetcher: ProductFetcher;
  let context: CartContext;

  beforeEach(() => {
    repository = createMockRepository();
    productFetcher = createMockProductFetcher();
    context = { session: createMockSession(), repository, productFetcher };
  });

  describe('AC-2: 確認後に商品が削除され合計が再計算される', () => {
    it('Then: 商品が削除されカートが返される', async () => {
      const existingCart = createMockCart({
        items: [
          createMockCartItem({ productId: '550e8400-e29b-41d4-a716-446655440001', price: 4980 }),
          createMockCartItem({ productId: '550e8400-e29b-41d4-a716-446655440002', productName: 'レザーウォレット', price: 12800 }),
        ],
        subtotal: 17780,
        tax: 1778,
        total: 19558,
        itemCount: 2,
      });
      vi.mocked(repository.findByUserId).mockResolvedValue(existingCart);

      const cartAfterRemove = createMockCart({
        items: [
          createMockCartItem({ productId: '550e8400-e29b-41d4-a716-446655440002', productName: 'レザーウォレット', price: 12800 }),
        ],
        subtotal: 12800,
        tax: 1280,
        total: 14080,
        itemCount: 1,
      });
      vi.mocked(repository.removeItem).mockResolvedValue(cartAfterRemove);

      const result = await removeFromCart(
        { productId: '550e8400-e29b-41d4-a716-446655440001' },
        context,
      );

      expect(result.items).toHaveLength(1);
      expect(result.items[0].productId).toBe('550e8400-e29b-41d4-a716-446655440002');
      expect(result.subtotal).toBe(12800);
      expect(result.tax).toBe(1280);
      expect(result.total).toBe(14080);
    });
  });

  describe('AC-4: 最後の商品を削除するとカートが空になる', () => {
    it('Then: 最後の商品を削除すると空のカートが返される', async () => {
      const existingCart = createMockCart({
        items: [createMockCartItem()],
        subtotal: 4980,
        tax: 498,
        total: 5478,
        itemCount: 1,
      });
      vi.mocked(repository.findByUserId).mockResolvedValue(existingCart);

      const emptyCart = createMockCart({
        items: [],
        subtotal: 0,
        tax: 0,
        total: 0,
        itemCount: 0,
      });
      vi.mocked(repository.removeItem).mockResolvedValue(emptyCart);

      const result = await removeFromCart(
        { productId: '550e8400-e29b-41d4-a716-446655440001' },
        context,
      );

      expect(result.items).toHaveLength(0);
      expect(result.subtotal).toBe(0);
      expect(result.total).toBe(0);
    });
  });

  describe('カートが存在しない場合', () => {
    it('Then: カートが存在しない場合エラーがスローされる', async () => {
      vi.mocked(repository.findByUserId).mockResolvedValue(null);

      await expect(
        removeFromCart(
          { productId: '550e8400-e29b-41d4-a716-446655440001' },
          context,
        ),
      ).rejects.toThrow('カート');
    });
  });
});
