/** US3: 管理者の注文管理 — ユースケース単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  ValidStatusTransitions,
  type OrderRepository,
  type CartFetcher,
  type Order,
  type OrderStatus,
} from '@/contracts/orders';
import {
  updateOrderStatus,
  getOrders,
  type OrdersContext,
  InvalidStatusTransitionError,
} from '@/domains/orders/api';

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

describe('管理者の注文管理 — US3', () => {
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

  describe('AC-1: 管理者が全ユーザーの注文一覧を閲覧できる', () => {
    it('Then: admin は userId フィルタなしで全注文を取得できる', async () => {
      const orders = [createMockOrder(), createMockOrder({ id: '550e8400-e29b-41d4-a716-000000000002', userId: '550e8400-e29b-41d4-a716-111111111111' })];
      vi.mocked(repository.findAll).mockResolvedValue(orders);
      vi.mocked(repository.count).mockResolvedValue(2);

      const result = await getOrders({}, adminContext);

      expect(result.orders).toHaveLength(2);
      expect(repository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ userId: undefined }),
      );
    });

    it('Then: ページネーション情報が含まれる', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([createMockOrder()]);
      vi.mocked(repository.count).mockResolvedValue(25);

      const result = await getOrders({ page: '1', limit: '20' }, adminContext);

      expect(result.pagination).toEqual({ page: 1, limit: 20, total: 25, totalPages: 2 });
    });
  });

  describe('AC-2: ステータスフィルタで絞り込めるr', () => {
    it('Then: status パラメータで絞り込みが repository に渡される', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(0);

      await getOrders({ status: 'pending' }, adminContext);

      expect(repository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'pending' }),
      );
    });
  });

  describe('AC-3: pending → confirmed 遷移', () => {
    it('Then: ステータスが confirmed に変更される', async () => {
      const order = createMockOrder({ status: 'pending' });
      const updatedOrder = { ...order, status: 'confirmed' as OrderStatus };
      vi.mocked(repository.findById).mockResolvedValue(order);
      vi.mocked(repository.updateStatus).mockResolvedValue(updatedOrder);

      const result = await updateOrderStatus(
        { id: order.id, status: 'confirmed' },
        adminContext,
      );

      expect(result.status).toBe('confirmed');
    });
  });

  describe('AC-4: confirmed → shipped 遷移', () => {
    it('Then: ステータスが shipped に変更される', async () => {
      const order = createMockOrder({ status: 'confirmed' });
      const updatedOrder = { ...order, status: 'shipped' as OrderStatus };
      vi.mocked(repository.findById).mockResolvedValue(order);
      vi.mocked(repository.updateStatus).mockResolvedValue(updatedOrder);

      const result = await updateOrderStatus(
        { id: order.id, status: 'shipped' },
        adminContext,
      );

      expect(result.status).toBe('shipped');
    });
  });

  describe('AC-5: shipped → delivered 遷移', () => {
    it('Then: ステータスが delivered に変更される', async () => {
      const order = createMockOrder({ status: 'shipped' });
      const updatedOrder = { ...order, status: 'delivered' as OrderStatus };
      vi.mocked(repository.findById).mockResolvedValue(order);
      vi.mocked(repository.updateStatus).mockResolvedValue(updatedOrder);

      const result = await updateOrderStatus(
        { id: order.id, status: 'delivered' },
        adminContext,
      );

      expect(result.status).toBe('delivered');
    });
  });

  describe('AC-6: pending → cancelled 遷移', () => {
    it('Then: ステータスが cancelled に変更される', async () => {
      const order = createMockOrder({ status: 'pending' });
      const updatedOrder = { ...order, status: 'cancelled' as OrderStatus };
      vi.mocked(repository.findById).mockResolvedValue(order);
      vi.mocked(repository.updateStatus).mockResolvedValue(updatedOrder);

      const result = await updateOrderStatus(
        { id: order.id, status: 'cancelled' },
        adminContext,
      );

      expect(result.status).toBe('cancelled');
    });
  });

  describe('AC-7: confirmed → cancelled 遷移', () => {
    it('Then: ステータスが cancelled に変更される', async () => {
      const order = createMockOrder({ status: 'confirmed' });
      const updatedOrder = { ...order, status: 'cancelled' as OrderStatus };
      vi.mocked(repository.findById).mockResolvedValue(order);
      vi.mocked(repository.updateStatus).mockResolvedValue(updatedOrder);

      const result = await updateOrderStatus(
        { id: order.id, status: 'cancelled' },
        adminContext,
      );

      expect(result.status).toBe('cancelled');
    });
  });

  describe('AC-8: delivered からの遷移不可', () => {
    it('Then: ステータス変更が拒否される', async () => {
      const order = createMockOrder({ status: 'delivered' });
      vi.mocked(repository.findById).mockResolvedValue(order);

      await expect(
        updateOrderStatus({ id: order.id, status: 'cancelled' }, adminContext),
      ).rejects.toThrow(InvalidStatusTransitionError);
    });
  });

  describe('AC-9: cancelled からの遷移不可', () => {
    it('Then: ステータス変更が拒否される', async () => {
      const order = createMockOrder({ status: 'cancelled' });
      vi.mocked(repository.findById).mockResolvedValue(order);

      await expect(
        updateOrderStatus({ id: order.id, status: 'confirmed' }, adminContext),
      ).rejects.toThrow(InvalidStatusTransitionError);
    });
  });

  describe('ValidStatusTransitions 定数の検証', () => {
    it('Then: 遷移マップが仕様通りに定義されている', () => {
      expect(ValidStatusTransitions.pending).toEqual(['confirmed', 'cancelled']);
      expect(ValidStatusTransitions.confirmed).toEqual(['shipped', 'cancelled']);
      expect(ValidStatusTransitions.shipped).toEqual(['delivered']);
      expect(ValidStatusTransitions.delivered).toEqual([]);
      expect(ValidStatusTransitions.cancelled).toEqual([]);
    });
  });
});
