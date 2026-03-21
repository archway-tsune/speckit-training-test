/** US1: チェックアウトと注文確定 — createOrder ユースケース単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { OrderRepository, CartFetcher, Order } from '@/contracts/orders';
import type { Cart } from '@/contracts/cart';
import { createOrder, EmptyCartError, type OrdersContext } from '@/domains/orders/api';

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

describe('createOrder — US1: チェックアウトと注文確定', () => {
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

  describe('AC-3: 注文が作成される', () => {
    it('Then: カートの商品で注文が作成され、注文エンティティが返される', async () => {
      const cart = createMockCart();
      const order = createMockOrder();
      vi.mocked(cartFetcher.getByUserId).mockResolvedValue(cart);
      vi.mocked(repository.create).mockResolvedValue(order);
      vi.mocked(cartFetcher.clear).mockResolvedValue(undefined);

      const result = await createOrder({ confirmed: true }, context);

      expect(result).toEqual(order);
      expect(repository.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('AC-3/FR-004: 消費税の計算', () => {
    it('Then: 税抜小計から消費税（10%、端数切り捨て）が正しく算出される', async () => {
      const cart = createMockCart({ subtotal: 9960 });
      const order = createMockOrder({ subtotal: 9960, tax: 996, total: 10956 });
      vi.mocked(cartFetcher.getByUserId).mockResolvedValue(cart);
      vi.mocked(repository.create).mockResolvedValue(order);
      vi.mocked(cartFetcher.clear).mockResolvedValue(undefined);

      await createOrder({ confirmed: true }, context);

      const createCall = vi.mocked(repository.create).mock.calls[0][0];
      expect(createCall.subtotal).toBe(9960);
      expect(createCall.tax).toBe(Math.floor(9960 * 0.1));
      expect(createCall.total).toBe(9960 + Math.floor(9960 * 0.1));
    });

    it('Then: 端数切り捨てで消費税が計算される（奇数金額）', async () => {
      const cart = createMockCart({ subtotal: 4999 });
      const order = createMockOrder({ subtotal: 4999, tax: 499, total: 5498 });
      vi.mocked(cartFetcher.getByUserId).mockResolvedValue(cart);
      vi.mocked(repository.create).mockResolvedValue(order);
      vi.mocked(cartFetcher.clear).mockResolvedValue(undefined);

      await createOrder({ confirmed: true }, context);

      const createCall = vi.mocked(repository.create).mock.calls[0][0];
      expect(createCall.tax).toBe(499); // Math.floor(4999 * 0.1) = 499
      expect(createCall.total).toBe(5498);
    });
  });

  describe('AC-3/FR-005: 注文エンティティに小計・消費税・合計金額を記録', () => {
    it('Then: repository.create に subtotal・tax・total の3フィールドが渡される', async () => {
      const cart = createMockCart({ subtotal: 3000 });
      const order = createMockOrder({ subtotal: 3000, tax: 300, total: 3300 });
      vi.mocked(cartFetcher.getByUserId).mockResolvedValue(cart);
      vi.mocked(repository.create).mockResolvedValue(order);
      vi.mocked(cartFetcher.clear).mockResolvedValue(undefined);

      await createOrder({ confirmed: true }, context);

      const createCall = vi.mocked(repository.create).mock.calls[0][0];
      expect(createCall).toHaveProperty('subtotal', 3000);
      expect(createCall).toHaveProperty('tax', 300);
      expect(createCall).toHaveProperty('total', 3300);
    });
  });

  describe('AC-4/FR-007: 注文確定後にカートがクリアされる', () => {
    it('Then: 注文作成後に cartFetcher.clear が呼ばれる', async () => {
      const cart = createMockCart();
      const order = createMockOrder();
      vi.mocked(cartFetcher.getByUserId).mockResolvedValue(cart);
      vi.mocked(repository.create).mockResolvedValue(order);
      vi.mocked(cartFetcher.clear).mockResolvedValue(undefined);

      await createOrder({ confirmed: true }, context);

      expect(cartFetcher.clear).toHaveBeenCalledWith(context.session.userId);
    });
  });

  describe('AC-5: カートが空の場合は注文不可', () => {
    it('Then: カートが空の場合は EmptyCartError がスローされる', async () => {
      const emptyCart = createMockCart({ items: [], subtotal: 0, itemCount: 0 });
      vi.mocked(cartFetcher.getByUserId).mockResolvedValue(emptyCart);

      await expect(createOrder({ confirmed: true }, context)).rejects.toThrow(EmptyCartError);
    });

    it('Then: カートが存在しない場合は EmptyCartError がスローされる', async () => {
      vi.mocked(cartFetcher.getByUserId).mockResolvedValue(null);

      await expect(createOrder({ confirmed: true }, context)).rejects.toThrow(EmptyCartError);
    });
  });

  describe('FR-005: 注文商品の記録', () => {
    it('Then: カートの商品情報が注文明細として記録される', async () => {
      const cart = createMockCart();
      const order = createMockOrder();
      vi.mocked(cartFetcher.getByUserId).mockResolvedValue(cart);
      vi.mocked(repository.create).mockResolvedValue(order);
      vi.mocked(cartFetcher.clear).mockResolvedValue(undefined);

      await createOrder({ confirmed: true }, context);

      const createCall = vi.mocked(repository.create).mock.calls[0][0];
      expect(createCall.items).toHaveLength(1);
      expect(createCall.items[0]).toMatchObject({
        productId: '550e8400-e29b-41d4-a716-446655440001',
        productName: 'ミニマルTシャツ',
        price: 4980,
        quantity: 2,
      });
    });
  });
});
