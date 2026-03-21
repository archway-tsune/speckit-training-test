/** US4: カートから商品を削除 — CartView UI 単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CartView } from '@/domains/cart/ui';
import type { Cart, CartItem } from '@/contracts/cart';

const NOW = new Date('2024-01-01');

function createMockCart(overrides: Partial<Cart> = {}): Cart {
  return {
    id: '550e8400-e29b-41d4-a716-446655440099',
    userId: '550e8400-e29b-41d4-a716-446655440000',
    items: [],
    subtotal: 0,
    tax: 0,
    total: 0,
    itemCount: 0,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function createMockCartItem(overrides: Partial<CartItem> = {}): CartItem {
  return {
    productId: '550e8400-e29b-41d4-a716-446655440001',
    productName: 'ミニマルTシャツ',
    price: 4980,
    imageUrl: 'https://picsum.photos/seed/tshirt/400/400',
    stock: 25,
    quantity: 1,
    addedAt: NOW,
    ...overrides,
  };
}

describe('CartView — US4: 商品の削除', () => {
  let onRemove: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    onRemove = vi.fn();
  });

  describe('AC-1: 削除ボタンクリックで確認ダイアログが表示される', () => {
    it('Then: 削除ボタンをクリックすると ConfirmDialog が表示される', () => {
      const cart = createMockCart({
        items: [
          createMockCartItem(),
          createMockCartItem({ productId: '550e8400-e29b-41d4-a716-446655440002', productName: 'レザーウォレット', price: 12800 }),
        ],
        subtotal: 17780,
        tax: 1778,
        total: 19558,
        itemCount: 2,
      });
      render(<CartView cart={cart} onRemove={onRemove} />);

      // 削除ボタンをクリック
      const deleteButton = screen.getByLabelText('ミニマルTシャツを削除');
      fireEvent.click(deleteButton);

      // ConfirmDialog が表示される
      expect(screen.getByTestId('confirm-dialog')).toBeInTheDocument();
      expect(screen.getByText('この商品をカートから削除しますか？')).toBeInTheDocument();
    });
  });

  describe('AC-2: 確認ダイアログで「確認」を選択すると onRemove が呼ばれる', () => {
    it('Then: 確認ボタンをクリックすると onRemove が商品IDで呼ばれる', () => {
      const cart = createMockCart({
        items: [
          createMockCartItem(),
          createMockCartItem({ productId: '550e8400-e29b-41d4-a716-446655440002', productName: 'レザーウォレット', price: 12800 }),
        ],
        subtotal: 17780,
        tax: 1778,
        total: 19558,
        itemCount: 2,
      });
      render(<CartView cart={cart} onRemove={onRemove} />);

      // 削除ボタンをクリック
      fireEvent.click(screen.getByLabelText('ミニマルTシャツを削除'));

      // 確認ボタンをクリック
      fireEvent.click(screen.getByTestId('confirm-button'));

      expect(onRemove).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440001');
    });
  });

  describe('AC-3: 確認ダイアログで「キャンセル」を選択すると商品は削除されない', () => {
    it('Then: キャンセルボタンをクリックすると onRemove は呼ばれない', () => {
      const cart = createMockCart({
        items: [createMockCartItem()],
        subtotal: 4980,
        tax: 498,
        total: 5478,
        itemCount: 1,
      });
      render(<CartView cart={cart} onRemove={onRemove} />);

      // 削除ボタンをクリック
      fireEvent.click(screen.getByLabelText('ミニマルTシャツを削除'));

      // キャンセルボタンをクリック
      fireEvent.click(screen.getByTestId('cancel-button'));

      expect(onRemove).not.toHaveBeenCalled();
    });

    it('Then: キャンセル後も商品名が表示されている', () => {
      const cart = createMockCart({
        items: [createMockCartItem()],
        subtotal: 4980,
        tax: 498,
        total: 5478,
        itemCount: 1,
      });
      render(<CartView cart={cart} onRemove={onRemove} />);

      fireEvent.click(screen.getByLabelText('ミニマルTシャツを削除'));
      fireEvent.click(screen.getByTestId('cancel-button'));

      expect(screen.getByText('ミニマルTシャツ')).toBeInTheDocument();
    });
  });

  describe('AC-1 補足: onRemove 未設定時は削除ボタンが表示されない', () => {
    it('Then: onRemove が未設定の場合、削除ボタンが存在しない', () => {
      const cart = createMockCart({
        items: [createMockCartItem()],
        subtotal: 4980,
        tax: 498,
        total: 5478,
        itemCount: 1,
      });
      render(<CartView cart={cart} />);

      expect(screen.queryByLabelText('ミニマルTシャツを削除')).not.toBeInTheDocument();
    });
  });
});
