/** US1: カートに商品を追加 — API 統合テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  AddToCartInputSchema,
  AddToCartOutputSchema,
  CartSchema,
  type CartRepository,
  type ProductFetcher,
  type Cart,
  type CartItem,
} from '@/contracts/cart';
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

describe('Cart API 統合テスト — US1: カートに商品を追加', () => {
  let repository: CartRepository;
  let productFetcher: ProductFetcher;
  let context: CartContext;

  beforeEach(() => {
    repository = createMockRepository();
    productFetcher = createMockProductFetcher();
    context = { session: createMockSession(), repository, productFetcher };
  });

  describe('入力スキーマ検証', () => {
    it('有効な productId と quantity でパースできる', () => {
      const parsed = AddToCartInputSchema.parse({
        productId: '550e8400-e29b-41d4-a716-446655440001',
        quantity: 1,
      });
      expect(parsed.productId).toBe('550e8400-e29b-41d4-a716-446655440001');
      expect(parsed.quantity).toBe(1);
    });

    it('quantity のデフォルト値が 1 である', () => {
      const parsed = AddToCartInputSchema.parse({
        productId: '550e8400-e29b-41d4-a716-446655440001',
      });
      expect(parsed.quantity).toBe(1);
    });

    it('無効な UUID の productId を拒否する', () => {
      expect(() =>
        AddToCartInputSchema.parse({ productId: 'invalid-id', quantity: 1 })
      ).toThrow('有効な商品ID');
    });

    it('quantity=0 を拒否する', () => {
      expect(() =>
        AddToCartInputSchema.parse({
          productId: '550e8400-e29b-41d4-a716-446655440001',
          quantity: 0,
        })
      ).toThrow('1以上');
    });
  });

  describe('出力スキーマ検証', () => {
    it('addToCart の出力が CartSchema に準拠する', async () => {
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
      const validated = AddToCartOutputSchema.parse(result);

      expect(validated.items).toHaveLength(1);
      expect(validated.subtotal).toBe(4980);
      expect(validated.tax).toBe(498);
      expect(validated.total).toBe(5478);
    });
  });

  describe('addToCart フロー — AC-1: 新規追加', () => {
    it('新規商品がカートに追加され、商品情報が含まれる', async () => {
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

      expect(result.items[0].productName).toBe('ミニマルTシャツ');
      expect(result.items[0].price).toBe(4980);
      expect(result.itemCount).toBe(1);
    });
  });

  describe('addToCart フロー — AC-2: 同一商品数量増加', () => {
    it('同一商品追加で数量が2に増加し items 長は1のまま', async () => {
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

  describe('addToCart フロー — AC-3: 在庫不足拒否', () => {
    it('在庫数に達している場合エラーがスローされ、メッセージに在庫を含む', async () => {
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

  describe('addToCart フロー — 商品不存在', () => {
    it('存在しない商品でエラーがスローされる', async () => {
      vi.mocked(productFetcher.findById).mockResolvedValue(null);

      await expect(
        addToCart({ productId: '550e8400-e29b-41d4-a716-446655440099', quantity: 1 }, context)
      ).rejects.toThrow('見つかりません');
    });
  });
});
