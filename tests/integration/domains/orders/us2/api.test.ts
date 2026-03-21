/** US2: 購入者の注文履歴・注文詳細閲覧 — API 統合テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  GetOrdersInputSchema,
  GetOrdersOutputSchema,
  GetOrderByIdInputSchema,
  OrderSchema,
  type OrderRepository,
  type CartFetcher,
  type Order,
} from '@/contracts/orders';
import { getOrders, getOrderById, type OrdersContext } from '@/domains/orders/api';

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

describe('注文一覧・詳細 API 統合テスト — US2', () => {
  let repository: OrderRepository;
  let cartFetcher: CartFetcher;
  let context: OrdersContext;

  beforeEach(() => {
    vi.clearAllMocks();
    repository = createMockRepository();
    cartFetcher = createMockCartFetcher();
    context = {
      session: { userId: '550e8400-e29b-41d4-a716-446655440000', role: 'buyer' },
      repository,
      cartFetcher,
    };
  });

  describe('AC-1: GetOrdersInputSchema のバリデーション', () => {
    it('Then: page と limit が有効な入力として受け入れられる', () => {
      const result = GetOrdersInputSchema.safeParse({ page: '1', limit: '20' });
      expect(result.success).toBe(true);
    });

    it('Then: page がデフォルト値 1 を持つ', () => {
      const result = GetOrdersInputSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('Then: status フィルタが有効', () => {
      const result = GetOrdersInputSchema.safeParse({ status: 'pending' });
      expect(result.success).toBe(true);
    });
  });

  describe('AC-1: getOrders の出力が GetOrdersOutputSchema に準拠する', () => {
    it('Then: 出力が GetOrdersOutputSchema でパースできる', async () => {
      const orders = [createMockOrder()];
      vi.mocked(repository.findAll).mockResolvedValue(orders);
      vi.mocked(repository.count).mockResolvedValue(1);

      const result = await getOrders({ page: '1', limit: '20' }, context);
      const parsed = GetOrdersOutputSchema.safeParse(result);

      expect(parsed.success).toBe(true);
    });
  });

  describe('AC-2: GetOrderByIdInputSchema のバリデーション', () => {
    it('Then: UUID の id が有効な入力として受け入れられる', () => {
      const result = GetOrderByIdInputSchema.safeParse({ id: '550e8400-e29b-41d4-a716-000000000001' });
      expect(result.success).toBe(true);
    });

    it('Then: 不正な id は拒否される', () => {
      const result = GetOrderByIdInputSchema.safeParse({ id: 'not-a-uuid' });
      expect(result.success).toBe(false);
    });
  });

  describe('AC-3: getOrderById の出力が OrderSchema に準拠する', () => {
    it('Then: 出力が OrderSchema でパースできる', async () => {
      const order = createMockOrder();
      vi.mocked(repository.findById).mockResolvedValue(order);

      const result = await getOrderById({ id: order.id }, context);
      const parsed = OrderSchema.safeParse(result);

      expect(parsed.success).toBe(true);
    });
  });
});
