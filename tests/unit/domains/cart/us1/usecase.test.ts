/** US1: カートに商品を追加 — addToCart ユースケース単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { CartRepository, ProductFetcher, Cart, CartItem } from '@/contracts/cart';
import { addToCart, type CartContext } from '@/domains/cart/api';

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

describe('addToCart — US1: カートに商品を追加', () => {
  let repository: CartRepository;
  let productFetcher: ProductFetcher;
  let context: CartContext;

  beforeEach(() => {
    repository = createMockRepository();
    productFetcher = createMockProductFetcher();
    context = { session: createMockSession(), repository, productFetcher };
  });

  describe('AC-1: 商品がカートに追加され、成功フィードバック用データが返る', () => {
    it('Then: 新規商品がカートに追加され、カートが返される', async () => {
      const product = { id: '550e8400-e29b-41d4-a716-446655440001', name: 'ミニマルTシャツ', price: 4980, imageUrl: 'https://picsum.photos/seed/tshirt/400/400', stock: 25 };
      vi.mocked(productFetcher.findById).mockResolvedValue(product);
      vi.mocked(repository.findByUserId).mockResolvedValue(createMockCart());
      const cartWithItem = createMockCart({
        items: [createMockCartItem()],
        subtotal: 4980,
        tax: 498,
        total: 5478,
        itemCount: 1,
      });
      vi.mocked(repository.addItem).mockResolvedValue(cartWithItem);

      const result = await addToCart({ productId: '550e8400-e29b-41d4-a716-446655440001', quantity: 1 }, context);

      expect(result.items).toHaveLength(1);
      expect(result.items[0].productId).toBe('550e8400-e29b-41d4-a716-446655440001');
      expect(result.items[0].quantity).toBe(1);
      expect(result.itemCount).toBe(1);
    });

    it('Then: カートが未作成の場合、新規カートを作成してから追加する', async () => {
      const product = { id: '550e8400-e29b-41d4-a716-446655440001', name: 'ミニマルTシャツ', price: 4980, imageUrl: 'https://picsum.photos/seed/tshirt/400/400', stock: 25 };
      vi.mocked(productFetcher.findById).mockResolvedValue(product);
      vi.mocked(repository.findByUserId).mockResolvedValue(null);
      vi.mocked(repository.create).mockResolvedValue(createMockCart());
      const cartWithItem = createMockCart({
        items: [createMockCartItem()],
        subtotal: 4980,
        tax: 498,
        total: 5478,
        itemCount: 1,
      });
      vi.mocked(repository.addItem).mockResolvedValue(cartWithItem);

      const result = await addToCart({ productId: '550e8400-e29b-41d4-a716-446655440001' }, context);

      expect(repository.create).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440000');
      expect(result.items).toHaveLength(1);
    });
  });

  describe('AC-2: 同一商品の再追加で数量が増加する', () => {
    it('Then: 既存アイテムの数量が2に増加し、items長は1のまま', async () => {
      const product = { id: '550e8400-e29b-41d4-a716-446655440001', name: 'ミニマルTシャツ', price: 4980, imageUrl: 'https://picsum.photos/seed/tshirt/400/400', stock: 25 };
      vi.mocked(productFetcher.findById).mockResolvedValue(product);
      const existingCart = createMockCart({
        items: [createMockCartItem({ quantity: 1 })],
        subtotal: 4980,
        tax: 498,
        total: 5478,
        itemCount: 1,
      });
      vi.mocked(repository.findByUserId).mockResolvedValue(existingCart);
      const updatedCart = createMockCart({
        items: [createMockCartItem({ quantity: 2 })],
        subtotal: 9960,
        tax: 996,
        total: 10956,
        itemCount: 2,
      });
      vi.mocked(repository.updateItemQuantity).mockResolvedValue(updatedCart);

      const result = await addToCart({ productId: '550e8400-e29b-41d4-a716-446655440001', quantity: 1 }, context);

      expect(result.items).toHaveLength(1);
      expect(result.items[0].quantity).toBe(2);
    });
  });

  describe('AC-3: 在庫不足時にカート追加が拒否される', () => {
    it('Then: カート内数量が在庫数と同数の場合、エラーがスローされる', async () => {
      const product = { id: '550e8400-e29b-41d4-a716-446655440001', name: 'ミニマルTシャツ', price: 4980, imageUrl: 'https://picsum.photos/seed/tshirt/400/400', stock: 5 };
      vi.mocked(productFetcher.findById).mockResolvedValue(product);
      const existingCart = createMockCart({
        items: [createMockCartItem({ quantity: 5, stock: 5 })],
        subtotal: 24900,
        tax: 2490,
        total: 27390,
        itemCount: 5,
      });
      vi.mocked(repository.findByUserId).mockResolvedValue(existingCart);

      await expect(
        addToCart({ productId: '550e8400-e29b-41d4-a716-446655440001', quantity: 1 }, context)
      ).rejects.toThrow('在庫');
    });
  });

  describe('AC-3 追加: 商品が存在しない場合', () => {
    it('Then: 存在しない商品IDでエラーがスローされる', async () => {
      vi.mocked(productFetcher.findById).mockResolvedValue(null);

      await expect(
        addToCart({ productId: '550e8400-e29b-41d4-a716-446655440099', quantity: 1 }, context)
      ).rejects.toThrow('見つかりません');
    });
  });
});
