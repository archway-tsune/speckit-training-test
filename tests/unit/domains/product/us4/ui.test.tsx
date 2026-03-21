/** US4: 商品削除 — AdminProductList 削除機能 UI 単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminProductList, type AdminProductListProps } from '@/domains/product/ui';
import type { Product } from '@/contracts/catalog';

const sampleProducts: Product[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'E2Eテスト商品',
    price: 3000,
    description: 'E2Eテスト用のデモ商品です。',
    imageUrl: 'https://picsum.photos/seed/test/400/400',
    stock: 10,
    status: 'published',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  },
];

function createDefaultProps(overrides: Partial<AdminProductListProps> = {}): AdminProductListProps {
  return {
    products: sampleProducts,
    pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
    onStatusChange: vi.fn(),
    onDelete: vi.fn(),
    onEdit: vi.fn(),
    onPageChange: vi.fn(),
    onNewProduct: vi.fn(),
    ...overrides,
  };
}

describe('AdminProductList 削除機能 — US4: 商品削除', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Given: 商品一覧が表示されている', () => {
    describe('When: 削除ボタンをクリックする', () => {
      it('Then: onDelete コールバックが商品IDで呼ばれる（AC-1 削除アクション発火）', async () => {
        const user = userEvent.setup();
        const onDelete = vi.fn();
        const props = createDefaultProps({ onDelete });
        render(<AdminProductList {...props} />);
        await user.click(screen.getByTestId('delete-button'));
        expect(onDelete).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440000');
      });
    });
  });
});
