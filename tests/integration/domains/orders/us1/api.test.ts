/** US1: チェックアウトと注文確定 — API 統合テスト
 * AC-3: 注文作成 スキーマ検証
 * FR-004: 消費税計算
 * FR-005: 3金額フィールド
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  CreateOrderInputSchema,
  OrderSchema,
  type OrderRepository,
  type CartFetcher,
  type Order,
} from '@/contracts/orders';
import type { Cart } from '@/contracts/cart';
import { createOrder, type OrdersContext } from '@/domains/orders/api';

const NOW = new Date('2024-01-01');

function createMockRepository(): OrderRepository {
  return {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    updateStatus: vi.fn(),
    count: vi.fn(),
  };
}

function createMockCartFetcher(): CartFetcher {
  return {
    getByUserId: vi.fn(),
    clear: vi.fn(),
  };
}

function createMockSession() {
  return { userId: '550e8400-e29b-41d4-a716-446655440000', role: 'buyer' as const };
}

function createMockCart(overrides: Partial<Cart> = {}): Cart {
  return {
    id: '550e8400-e29b-41d4-a716-446655440099',
    userId: '550e8400-e29b-41d4-a716-446655440000',
    items: [
      {
        productId: '550e8400-e29b-41d4-a716-446655440001',
        productName: 'ミニマルTシャツ',
        price: 4980,
        imageUrl: 'https://picsum.photos/seed/tshirt/400/400',
        stock: 25,
        quantity: 2,
        addedAt: NOW,
      },
    ],
    subtotal: 9960,
    tax: 996,
    total: 10956,
    itemCount: 2,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function createMockOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: '550e8400-e29b-41d4-a716-000000000001',
    userId: '550e8400-e29b-41d4-a716-446655440000',
    items: [
      {
        productId: '550e8400-e29b-41d4-a716-446655440001',
        productName: 'ミニマルTシャツ',
        price: 4980,
        quantity: 2,
      },
    ],
    subtotal: 9960,
    tax: 996,
    total: 10956,
    status: 'pending',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

describe('注文作成 API 統合テスト — US1', () => {
  let repository: OrderRepository;
  let cartFetcher: CartFetcher;
  let context: OrdersContext;

  beforeEach(() => {
    vi.clearAllMocks();
    repository = createMockRepository();
    cartFetcher = createMockCartFetcher();
    context = {
      session: createMockSession(),
      repository,
      cartFetcher,
    };
  });

  describe('AC-3/FR-004: CreateOrderInputSchema のバリデーション', () => {
    it('Then: confirmed: true は有効な入力として受け入れられる', () => {
      const result = CreateOrderInputSchema.safeParse({ confirmed: true });
      expect(result.success).toBe(true);
    });

    it('Then: confirmed: false は拒否される', () => {
      const result = CreateOrderInputSchema.safeParse({ confirmed: false });
      expect(result.success).toBe(false);
    });

    it('Then: confirmed が未指定の場合は拒否される', () => {
      const result = CreateOrderInputSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  describe('AC-3/FR-005: 注文出力が OrderSchema に準拠する', () => {
    it('Then: createOrder の戻り値が OrderSchema でパースできる', async () => {
      const cart = createMockCart();
      const order = createMockOrder();
      vi.mocked(cartFetcher.getByUserId).mockResolvedValue(cart);
      vi.mocked(repository.create).mockResolvedValue(order);
      vi.mocked(cartFetcher.clear).mockResolvedValue(undefined);

      const result = await createOrder({ confirmed: true }, context);
      const parsed = OrderSchema.safeParse(result);

      expect(parsed.success).toBe(true);
    });

    it('Then: 出力に subtotal・tax・total の3フィールドが含まれる', async () => {
      const cart = createMockCart();
      const order = createMockOrder();
      vi.mocked(cartFetcher.getByUserId).mockResolvedValue(cart);
      vi.mocked(repository.create).mockResolvedValue(order);
      vi.mocked(cartFetcher.clear).mockResolvedValue(undefined);

      const result = await createOrder({ confirmed: true }, context);

      expect(result).toHaveProperty('subtotal');
      expect(result).toHaveProperty('tax');
      expect(result).toHaveProperty('total');
      expect(typeof result.subtotal).toBe('number');
      expect(typeof result.tax).toBe('number');
      expect(typeof result.total).toBe('number');
    });
  });

  describe('FR-004: 消費税の計算精度', () => {
    it('Then: 税計算が Math.floor(subtotal * 0.1) に従う', async () => {
      const cart = createMockCart({ subtotal: 4999 });
      const order = createMockOrder({ subtotal: 4999, tax: 499, total: 5498 });
      vi.mocked(cartFetcher.getByUserId).mockResolvedValue(cart);
      vi.mocked(repository.create).mockResolvedValue(order);
      vi.mocked(cartFetcher.clear).mockResolvedValue(undefined);

      await createOrder({ confirmed: true }, context);

      const createCall = vi.mocked(repository.create).mock.calls[0][0];
      expect(createCall.tax).toBe(Math.floor(4999 * 0.1));
    });
  });
});
