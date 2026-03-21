/** US2: 購入者の注文履歴・注文詳細閲覧 — UI 単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OrderList, OrderDetail } from '@/domains/orders/ui';
import type { Order } from '@/contracts/orders';

const NOW = new Date('2024-01-01T10:30:00Z');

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

describe('OrderList — US2: 注文履歴', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('AC-1: 注文一覧の表示', () => {
    it('Then: 注文ID先頭8桁が表示される', () => {
      const orders = [createMockOrder()];
      render(<OrderList orders={orders} pagination={null} />);
      // 550e8400 が先頭8桁
      expect(screen.getByText(/550e8400/)).toBeInTheDocument();
    });

    it('Then: 注文日が表示される', () => {
      const orders = [createMockOrder()];
      render(<OrderList orders={orders} pagination={null} />);
      // formatDateTime(2024-01-01T10:30:00Z) → 日本語ロケール日付を含む
      expect(screen.getByText(/2024/)).toBeInTheDocument();
    });

    it('Then: 商品数が表示される', () => {
      const orders = [createMockOrder()];
      render(<OrderList orders={orders} pagination={null} />);
      // quantity=2 → "2点"
      expect(screen.getByText('2点')).toBeInTheDocument();
    });

    it('Then: 合計金額が表示される', () => {
      const orders = [createMockOrder({ total: 10956 })];
      render(<OrderList orders={orders} pagination={null} />);
      expect(screen.getByText('¥10,956')).toBeInTheDocument();
    });

    it('Then: ステータスバッジが表示される', () => {
      const orders = [createMockOrder({ status: 'pending' })];
      render(<OrderList orders={orders} pagination={null} />);
      expect(screen.getByTestId('status-badge')).toBeInTheDocument();
    });

    it('Then: 注文クリックで onOrderClick が呼ばれる', async () => {
      const user = userEvent.setup();
      const onOrderClick = vi.fn();
      const orders = [createMockOrder()];
      render(<OrderList orders={orders} pagination={null} onOrderClick={onOrderClick} />);

      const detailButton = screen.getByRole('button', { name: /詳細/ });
      await user.click(detailButton);

      expect(onOrderClick).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-000000000001');
    });
  });

  describe('AC-2: ページネーション', () => {
    it('Then: ページネーション情報が表示される', () => {
      const orders = [createMockOrder()];
      render(
        <OrderList
          orders={orders}
          pagination={{ page: 1, limit: 20, total: 25, totalPages: 2 }}
          onPageChange={vi.fn()}
        />,
      );
      expect(screen.getByTestId('pagination-info')).toBeInTheDocument();
    });
  });
});

describe('OrderDetail — US2: 注文詳細', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('AC-3: 注文詳細の表示', () => {
    it('Then: 注文IDが表示される', () => {
      const order = createMockOrder();
      render(<OrderDetail order={order} />);
      expect(screen.getByText(/550e8400-e29b-41d4-a716-000000000001/)).toBeInTheDocument();
    });

    it('Then: ステータスバッジが表示される', () => {
      const order = createMockOrder({ status: 'confirmed' });
      render(<OrderDetail order={order} />);
      expect(screen.getByTestId('status-badge')).toBeInTheDocument();
    });

    it('Then: 注文日時が表示される', () => {
      const order = createMockOrder();
      render(<OrderDetail order={order} />);
      // formatDateTime で注文日時が表示される
      expect(screen.getByText(/2024/)).toBeInTheDocument();
    });

    it('Then: 商品名が表示される', () => {
      const order = createMockOrder();
      render(<OrderDetail order={order} />);
      expect(screen.getByText('ミニマルTシャツ')).toBeInTheDocument();
    });

    it('Then: 小計・消費税・合計金額が表示される', () => {
      const order = createMockOrder({ subtotal: 9960, tax: 996, total: 10956 });
      render(<OrderDetail order={order} />);
      expect(screen.getByText('¥9,960')).toBeInTheDocument();
      expect(screen.getByText('¥996', { exact: false })).toBeInTheDocument();
      expect(screen.getByText('¥10,956', { exact: false })).toBeInTheDocument();
    });

    it('Then: 戻るボタンクリックで onBack が呼ばれる', async () => {
      const user = userEvent.setup();
      const onBack = vi.fn();
      const order = createMockOrder();
      render(<OrderDetail order={order} onBack={onBack} />);

      const backButton = screen.getByRole('button', { name: /戻る/ });
      await user.click(backButton);

      expect(onBack).toHaveBeenCalledTimes(1);
    });
  });
});
