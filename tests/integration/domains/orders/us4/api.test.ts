/** US4: アクセス制御 — API 統合テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  type OrderRepository,
  type CartFetcher,
} from '@/contracts/orders';
import { updateOrderStatus, getOrderById, type OrdersContext } from '@/domains/orders/api';
import { ForbiddenError } from '@/foundation/auth/authorize';

const NOW = new Date('2024-01-01');

describe('US4: アクセス制御 — API 統合', () => {
  let mockRepository: OrderRepository;
  let mockCartFetcher: CartFetcher;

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

  describe('AC-4: 購入者が管理者専用操作を実行できない', () => {
    it('buyer セッションで updateOrderStatus を呼ぶと ForbiddenError がスローされる', async () => {
      const context: OrdersContext = {
        session: { userId: 'buyer-1', role: 'buyer' },
        repository: mockRepository,
        cartFetcher: mockCartFetcher,
      };

      await expect(
        updateOrderStatus({ id: '550e8400-e29b-41d4-a716-446655440001', status: 'confirmed' }, context),
      ).rejects.toThrow(ForbiddenError);
    });

    it('ForbiddenError のメッセージが適切である', async () => {
      const context: OrdersContext = {
        session: { userId: 'buyer-1', role: 'buyer' },
        repository: mockRepository,
        cartFetcher: mockCartFetcher,
      };

      await expect(
        updateOrderStatus({ id: '550e8400-e29b-41d4-a716-446655440001', status: 'confirmed' }, context),
      ).rejects.toThrow('この操作を行う権限がありません');
    });
  });

  describe('AC-4: 購入者が他ユーザーの注文にアクセスできない', () => {
    it('buyer が他人の注文を取得しようとすると NotFoundError がスローされる', async () => {
      const otherOrder = {
        id: '660e8400-e29b-41d4-a716-446655440099',
        userId: 'other-user',
        items: [{ productId: '550e8400-e29b-41d4-a716-446655440000', productName: 'テスト商品', price: 3000, quantity: 1 }],
        subtotal: 3000,
        tax: 300,
        total: 3300,
        status: 'pending' as const,
        createdAt: NOW,
        updatedAt: NOW,
      };
      (mockRepository.findById as ReturnType<typeof vi.fn>).mockResolvedValue(otherOrder);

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
