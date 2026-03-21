/** US3: 管理者の注文管理 — API 統合テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  UpdateOrderStatusInputSchema,
  UpdateOrderStatusOutputSchema,
  GetOrdersInputSchema,
  OrderSchema,
  type OrderRepository,
  type CartFetcher,
  type Order,
  type OrderStatus,
} from '@/contracts/orders';
import { updateOrderStatus, getOrders, type OrdersContext, InvalidStatusTransitionError } from '@/domains/orders/api';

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
        productName: 'テスト商品',
        price: 3000,
        quantity: 1,
      },
    ],
    subtotal: 3000,
    tax: 300,
    total: 3300,
    status: 'pending',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

describe('管理者の注文管理 API 統合テスト — US3', () => {
  let repository: OrderRepository;
  let cartFetcher: CartFetcher;
  let adminContext: OrdersContext;

  beforeEach(() => {
    vi.clearAllMocks();
    repository = createMockRepository();
    cartFetcher = createMockCartFetcher();
    adminContext = {
      session: { userId: '550e8400-e29b-41d4-a716-999999999999', role: 'admin' },
      repository,
      cartFetcher,
    };
  });

  describe('AC-1: UpdateOrderStatusInputSchema のバリデーション', () => {
    it('Then: 有効な id と status が受け入れられる', () => {
      const result = UpdateOrderStatusInputSchema.safeParse({
        id: '550e8400-e29b-41d4-a716-000000000001',
        status: 'confirmed',
      });
      expect(result.success).toBe(true);
    });

    it('Then: 不正な status は拒否される', () => {
      const result = UpdateOrderStatusInputSchema.safeParse({
        id: '550e8400-e29b-41d4-a716-000000000001',
        status: 'invalid-status',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('AC-2: GetOrdersInputSchema のステータスフィルタ', () => {
    it('Then: status フィルタが受け入れられる', () => {
      const result = GetOrdersInputSchema.safeParse({ status: 'pending' });
      expect(result.success).toBe(true);
    });

    it('Then: 不正な status フィルタは拒否される', () => {
      const result = GetOrdersInputSchema.safeParse({ status: 'invalid' });
      expect(result.success).toBe(false);
    });
  });

  describe('AC-3: updateOrderStatus の出力が UpdateOrderStatusOutputSchema に準拠する', () => {
    it('Then: 正常遷移の出力が OrderSchema でパースできる', async () => {
      const order = createMockOrder({ status: 'pending' });
      const updatedOrder = { ...order, status: 'confirmed' as OrderStatus };
      vi.mocked(repository.findById).mockResolvedValue(order);
      vi.mocked(repository.updateStatus).mockResolvedValue(updatedOrder);

      const result = await updateOrderStatus(
        { id: order.id, status: 'confirmed' },
        adminContext,
      );
      const parsed = UpdateOrderStatusOutputSchema.safeParse(result);

      expect(parsed.success).toBe(true);
    });
  });

  describe('AC-8/9: 不正遷移の検証', () => {
    it('Then: delivered からの遷移で InvalidStatusTransitionError が発生する', async () => {
      const order = createMockOrder({ status: 'delivered' });
      vi.mocked(repository.findById).mockResolvedValue(order);

      await expect(
        updateOrderStatus({ id: order.id, status: 'cancelled' }, adminContext),
      ).rejects.toThrow(InvalidStatusTransitionError);
    });

    it('Then: cancelled からの遷移で InvalidStatusTransitionError が発生する', async () => {
      const order = createMockOrder({ status: 'cancelled' });
      vi.mocked(repository.findById).mockResolvedValue(order);

      await expect(
        updateOrderStatus({ id: order.id, status: 'confirmed' }, adminContext),
      ).rejects.toThrow(InvalidStatusTransitionError);
    });
  });

  describe('AC-1: getOrders の admin 向け出力', () => {
    it('Then: admin は userId なしで全注文を取得できる', async () => {
      const orders = [createMockOrder()];
      vi.mocked(repository.findAll).mockResolvedValue(orders);
      vi.mocked(repository.count).mockResolvedValue(1);

      const result = await getOrders({}, adminContext);

      expect(result.orders).toHaveLength(1);
      expect(result.pagination.total).toBe(1);
    });
  });
});
