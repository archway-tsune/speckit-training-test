/** US2: カート内容の確認 — getCart ユースケース単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { CartRepository, ProductFetcher, Cart, CartItem } from '@/contracts/cart';
import { getCart, type CartContext } from '@/domains/cart/api';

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

describe('getCart — US2: カート内容の確認', () => {
  let repository: CartRepository;
  let productFetcher: ProductFetcher;
  let context: CartContext;

  beforeEach(() => {
    repository = createMockRepository();
    productFetcher = createMockProductFetcher();
    context = { session: createMockSession(), repository, productFetcher };
  });

  describe('AC-1: カートの商品一覧と合計金額が返される', () => {
    it('Then: 各商品の productName・price・quantity・imageUrl が含まれるカートが返される', async () => {
      const cart = createMockCart({
        items: [
          createMockCartItem({ productName: 'ミニマルTシャツ', price: 4980, quantity: 2, imageUrl: 'https://picsum.photos/seed/tshirt/400/400' }),
          createMockCartItem({ productId: '550e8400-e29b-41d4-a716-446655440002', productName: 'オーガニックコットンパンツ', price: 7980, quantity: 1, imageUrl: undefined }),
        ],
        subtotal: 17940,
        tax: 1794,
        total: 19734,
        itemCount: 3,
      });
      vi.mocked(repository.findByUserId).mockResolvedValue(cart);

      const result = await getCart({}, context);

      expect(result.items).toHaveLength(2);
      expect(result.items[0].productName).toBe('ミニマルTシャツ');
      expect(result.items[0].price).toBe(4980);
      expect(result.items[0].quantity).toBe(2);
      expect(result.items[0].imageUrl).toBe('https://picsum.photos/seed/tshirt/400/400');
      expect(result.items[1].productName).toBe('オーガニックコットンパンツ');
    });

    it('Then: subtotal・tax・total・itemCount が正しく返される', async () => {
      const cart = createMockCart({
        items: [createMockCartItem({ price: 4980, quantity: 2 })],
        subtotal: 9960,
        tax: 996,
        total: 10956,
        itemCount: 2,
      });
      vi.mocked(repository.findByUserId).mockResolvedValue(cart);

      const result = await getCart({}, context);

      expect(result.subtotal).toBe(9960);
      expect(result.tax).toBe(996);
      expect(result.total).toBe(10956);
      expect(result.itemCount).toBe(2);
    });
  });

  describe('AC-2: 消費税計算が正しい', () => {
    it('Then: 商品合計5000円 → 消費税500円・総合計5500円', async () => {
      const cart = createMockCart({
        items: [
          createMockCartItem({ productId: '550e8400-e29b-41d4-a716-446655440001', productName: '商品A', price: 1000, quantity: 2 }),
          createMockCartItem({ productId: '550e8400-e29b-41d4-a716-446655440002', productName: '商品B', price: 3000, quantity: 1 }),
        ],
        subtotal: 5000,
        tax: 500,
        total: 5500,
        itemCount: 3,
      });
      vi.mocked(repository.findByUserId).mockResolvedValue(cart);

      const result = await getCart({}, context);

      expect(result.subtotal).toBe(5000);
      expect(result.tax).toBe(500);
      expect(result.total).toBe(5500);
    });
  });

  describe('カート未作成時', () => {
    it('Then: 新規カートを作成して返す', async () => {
      vi.mocked(repository.findByUserId).mockResolvedValue(null);
      const emptyCart = createMockCart();
      vi.mocked(repository.create).mockResolvedValue(emptyCart);

      const result = await getCart({}, context);

      expect(repository.create).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440000');
      expect(result.items).toHaveLength(0);
      expect(result.itemCount).toBe(0);
    });
  });
});
