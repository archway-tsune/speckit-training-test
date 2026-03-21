/** US2: 購入者の注文履歴・注文詳細閲覧 — ユースケース単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { OrderRepository, CartFetcher, Order } from '@/contracts/orders';
import { getOrders, getOrderById, NotFoundError, type OrdersContext } from '@/domains/orders/api';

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

describe('getOrders / getOrderById — US2: 注文履歴・注文詳細', () => {
  let repository: OrderRepository;
  let cartFetcher: CartFetcher;
  let buyerContext: OrdersContext;

  beforeEach(() => {
    vi.clearAllMocks();
    repository = createMockRepository();
    cartFetcher = createMockCartFetcher();
    buyerContext = {
      session: { userId: '550e8400-e29b-41d4-a716-446655440000', role: 'buyer' },
      repository,
      cartFetcher,
    };
  });

  describe('AC-1: 自分の注文一覧が表示される', () => {
    it('Then: buyer は自分の注文のみ取得される', async () => {
      const orders = [createMockOrder()];
      vi.mocked(repository.findAll).mockResolvedValue(orders);
      vi.mocked(repository.count).mockResolvedValue(1);

      const result = await getOrders({ page: '1', limit: '20' }, buyerContext);

      expect(repository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ userId: buyerContext.session.userId }),
      );
      expect(result.orders).toHaveLength(1);
    });

    it('Then: ページネーション情報が返される', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(25);

      const result = await getOrders({ page: '1', limit: '20' }, buyerContext);

      expect(result.pagination).toMatchObject({
        page: 1,
        limit: 20,
        total: 25,
        totalPages: 2,
      });
    });
  });

  describe('AC-2: ページネーション', () => {
    it('Then: 2ページ目のオフセットが正しく計算される', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(25);

      await getOrders({ page: '2', limit: '20' }, buyerContext);

      expect(repository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ offset: 20, limit: 20 }),
      );
    });
  });

  describe('AC-3: 注文詳細の取得', () => {
    it('Then: 注文IDで注文詳細が取得できる', async () => {
      const order = createMockOrder();
      vi.mocked(repository.findById).mockResolvedValue(order);

      const result = await getOrderById({ id: order.id }, buyerContext);

      expect(result).toEqual(order);
      expect(result.subtotal).toBe(9960);
      expect(result.tax).toBe(996);
      expect(result.total).toBe(10956);
    });

    it('Then: 存在しない注文IDの場合は NotFoundError がスローされる', async () => {
      vi.mocked(repository.findById).mockResolvedValue(null);

      await expect(
        getOrderById({ id: '550e8400-e29b-41d4-a716-999999999999' }, buyerContext),
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('AC-4: 他人の注文にアクセスできない', () => {
    it('Then: 他のユーザーの注文にアクセスすると NotFoundError がスローされる', async () => {
      const otherUserOrder = createMockOrder({
        userId: '550e8400-e29b-41d4-a716-999999999999',
      });
      vi.mocked(repository.findById).mockResolvedValue(otherUserOrder);

      await expect(
        getOrderById({ id: otherUserOrder.id }, buyerContext),
      ).rejects.toThrow(NotFoundError);
    });
  });
});
