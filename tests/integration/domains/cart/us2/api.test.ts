/** US2: カート内容の確認 — API 統合テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  GetCartInputSchema,
  GetCartOutputSchema,
  CartSchema,
  type CartRepository,
  type ProductFetcher,
  type Cart,
  type CartItem,
} from '@/contracts/cart';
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

describe('Cart API 統合テスト — US2: カート内容の確認', () => {
  let repository: CartRepository;
  let productFetcher: ProductFetcher;
  let context: CartContext;

  beforeEach(() => {
    repository = createMockRepository();
    productFetcher = createMockProductFetcher();
    context = { session: createMockSession(), repository, productFetcher };
  });

  describe('入力スキーマ検証', () => {
    it('空オブジェクトでパースできる（GetCartInput は入力なし）', () => {
      const parsed = GetCartInputSchema.parse({});
      expect(parsed).toEqual({});
    });
  });

  describe('出力スキーマ検証', () => {
    it('getCart の出力が GetCartOutputSchema に準拠する', async () => {
      const cart = createMockCart({
        items: [
          createMockCartItem({ price: 1000, quantity: 2 }),
          createMockCartItem({ productId: '550e8400-e29b-41d4-a716-446655440002', productName: '商品B', price: 3000, quantity: 1 }),
        ],
        subtotal: 5000,
        tax: 500,
        total: 5500,
        itemCount: 3,
      });
      vi.mocked(repository.findByUserId).mockResolvedValue(cart);

      const result = await getCart({}, context);
      const validated = GetCartOutputSchema.parse(result);

      expect(validated.items).toHaveLength(2);
      expect(validated.subtotal).toBe(5000);
      expect(validated.tax).toBe(500);
      expect(validated.total).toBe(5500);
      expect(validated.itemCount).toBe(3);
    });

    it('CartSchema が items 配列内の全フィールドを検証する', () => {
      const validCart = {
        id: '550e8400-e29b-41d4-a716-446655440099',
        userId: '550e8400-e29b-41d4-a716-446655440000',
        items: [{
          productId: '550e8400-e29b-41d4-a716-446655440001',
          productName: 'ミニマルTシャツ',
          price: 4980,
          imageUrl: 'https://picsum.photos/seed/tshirt/400/400',
          stock: 25,
          quantity: 1,
          addedAt: '2024-01-01T00:00:00.000Z',
        }],
        subtotal: 4980,
        tax: 498,
        total: 5478,
        itemCount: 1,
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
      };
      const parsed = CartSchema.parse(validCart);
      expect(parsed.items[0].productName).toBe('ミニマルTシャツ');
      expect(parsed.items[0].price).toBe(4980);
      expect(parsed.items[0].stock).toBe(25);
      expect(parsed.items[0].quantity).toBe(1);
    });
  });

  describe('getCart フロー — AC-1: 商品一覧と合計が含まれるカートを返す', () => {
    it('カートの全アイテム情報（productName, price, quantity, imageUrl）が出力に含まれる', async () => {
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

      expect(result.items[0].productName).toBe('ミニマルTシャツ');
      expect(result.items[0].price).toBe(4980);
      expect(result.items[0].quantity).toBe(2);
      expect(result.items[1].productName).toBe('オーガニックコットンパンツ');
      expect(result.items[1].price).toBe(7980);
      expect(result.subtotal).toBe(17940);
      expect(result.tax).toBe(1794);
      expect(result.total).toBe(19734);
    });
  });

  describe('getCart フロー — AC-2: 消費税計算', () => {
    it('商品合計5000円 → 消費税500円（10%）・総合計5500円のカートが返される', async () => {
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

  describe('getCart フロー — FR-011: 空カート', () => {
    it('カート未作成時に空のカートを新規作成して返す', async () => {
      vi.mocked(repository.findByUserId).mockResolvedValue(null);
      const emptyCart = createMockCart();
      vi.mocked(repository.create).mockResolvedValue(emptyCart);

      const result = await getCart({}, context);

      expect(result.items).toHaveLength(0);
      expect(result.subtotal).toBe(0);
      expect(result.tax).toBe(0);
      expect(result.total).toBe(0);
      expect(result.itemCount).toBe(0);
    });
  });
});
