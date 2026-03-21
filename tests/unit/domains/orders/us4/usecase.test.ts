/** US4: アクセス制御 — 単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { updateOrderStatus, getOrderById } from '@/domains/orders/api';
import type { OrdersContext } from '@/domains/orders/api';
import { ForbiddenError } from '@/foundation/auth/authorize';

describe('US4: アクセス制御', () => {
  let mockRepository: OrdersContext['repository'];
  let mockCartFetcher: OrdersContext['cartFetcher'];

  beforeEach(() => {
    mockRepository = {
      findAll: vi.fn(),
      count: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      updateStatus: vi.fn(),
    };
    mockCartFetcher = {
      getByUserId: vi.fn(),
      clear: vi.fn(),
    };
  });

  describe('AC-4: 購入者がupdateOrderStatusを呼ぶとForbiddenError', () => {
    it('buyer ロールで updateOrderStatus を呼ぶと ForbiddenError がスローされる', async () => {
      const context: OrdersContext = {
        session: { userId: 'buyer-1', role: 'buyer' },
        repository: mockRepository,
        cartFetcher: mockCartFetcher,
      };

      await expect(
        updateOrderStatus({ id: '550e8400-e29b-41d4-a716-446655440001', status: 'confirmed' }, context),
      ).rejects.toThrow(ForbiddenError);
    });
  });

  describe('AC-4: 購入者が他人の注文にアクセスできない', () => {
    it('buyer が他人の注文を getOrderById で取得しようとすると NotFoundError', async () => {
      const otherUserOrder = {
        id: '660e8400-e29b-41d4-a716-446655440099',
        userId: 'other-user',
        items: [],
        subtotal: 1000,
        tax: 100,
        total: 1100,
        status: 'pending' as const,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      (mockRepository.findById as ReturnType<typeof vi.fn>).mockResolvedValue(otherUserOrder);

      const context: OrdersContext = {
        session: { userId: 'buyer-1', role: 'buyer' },
        repository: mockRepository,
        cartFetcher: mockCartFetcher,
      };

      await expect(
        getOrderById({ id: '660e8400-e29b-41d4-a716-446655440099' }, context),
      ).rejects.toThrow('注文が見つかりません');
    });
  });
});
