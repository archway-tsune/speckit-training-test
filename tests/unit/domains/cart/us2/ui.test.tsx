/** US2: カート内容の確認 — CartView UI 単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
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

describe('CartView — US2: カート内容の確認', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('AC-1: 商品一覧と合計金額の表示', () => {
    it('Then: 各商品の商品名が表示される', () => {
      const cart = createMockCart({
        items: [
          createMockCartItem({ productName: 'ミニマルTシャツ' }),
          createMockCartItem({ productId: '550e8400-e29b-41d4-a716-446655440002', productName: 'オーガニックコットンパンツ' }),
        ],
        subtotal: 12960,
        tax: 1296,
        total: 14256,
        itemCount: 2,
      });
      render(<CartView cart={cart} />);
      expect(screen.getByText('ミニマルTシャツ')).toBeInTheDocument();
      expect(screen.getByText('オーガニックコットンパンツ')).toBeInTheDocument();
    });

    it('Then: 各商品の単価が表示される', () => {
      const cart = createMockCart({
        items: [createMockCartItem({ price: 4980, quantity: 2 })],
        subtotal: 9960,
        tax: 996,
        total: 10956,
        itemCount: 2,
      });
      render(<CartView cart={cart} />);
      // 単価 ¥4,980 は1箇所のみ（小計 ¥9,960 とは異なる）
      expect(screen.getByText('¥4,980')).toBeInTheDocument();
    });

    it('Then: 各商品の数量が QuantitySelector で表示される', () => {
      const cart = createMockCart({
        items: [createMockCartItem({ quantity: 3 })],
        subtotal: 14940,
        tax: 1494,
        total: 16434,
        itemCount: 3,
      });
      render(<CartView cart={cart} />);
      expect(screen.getByTestId('quantity-value')).toHaveTextContent('3');
    });

    it('Then: 各商品の小計（単価×数量）が表示される', () => {
      const cart = createMockCart({
        items: [
          createMockCartItem({ price: 1000, quantity: 2 }),
          createMockCartItem({ productId: '550e8400-e29b-41d4-a716-446655440002', productName: '商品B', price: 3000, quantity: 1 }),
        ],
        subtotal: 5000,
        tax: 500,
        total: 5500,
        itemCount: 3,
      });
      render(<CartView cart={cart} />);
      // 商品Aの小計: 1000 * 2 = 2000 → '¥2,000'（cart subtotal は ¥5,000 なので重複しない）
      expect(screen.getByText('¥2,000')).toBeInTheDocument();
      // 商品Bの小計: 3000 * 1 = 3000 → '¥3,000'（unit price と同値のため getAllByText で確認）
      expect(screen.getAllByText('¥3,000').length).toBeGreaterThanOrEqual(1);
    });

    it('Then: 画像未設定の商品に ImagePlaceholder が表示される', () => {
      const cart = createMockCart({
        items: [createMockCartItem({ imageUrl: undefined })],
        subtotal: 4980,
        tax: 498,
        total: 5478,
        itemCount: 1,
      });
      render(<CartView cart={cart} />);
      expect(screen.getByTestId('image-placeholder')).toBeInTheDocument();
    });

    it('Then: 商品合計（subtotal）が testid で表示される', () => {
      const cart = createMockCart({
        items: [createMockCartItem({ price: 4980, quantity: 2 })],
        subtotal: 9960,
        tax: 996,
        total: 10956,
        itemCount: 2,
      });
      render(<CartView cart={cart} />);
      expect(screen.getByTestId('cart-subtotal')).toHaveTextContent('¥9,960');
    });

    it('Then: 消費税（tax）が testid で表示される', () => {
      const cart = createMockCart({
        items: [createMockCartItem({ price: 4980, quantity: 2 })],
        subtotal: 9960,
        tax: 996,
        total: 10956,
        itemCount: 2,
      });
      render(<CartView cart={cart} />);
      expect(screen.getByTestId('cart-tax')).toHaveTextContent('¥996');
    });

    it('Then: 総合計（total）が testid で表示される', () => {
      const cart = createMockCart({
        items: [createMockCartItem({ price: 4980, quantity: 2 })],
        subtotal: 9960,
        tax: 996,
        total: 10956,
        itemCount: 2,
      });
      render(<CartView cart={cart} />);
      expect(screen.getByTestId('cart-total')).toHaveTextContent('¥10,956');
    });
  });

  describe('AC-2: 消費税計算の正確な表示', () => {
    it('Then: 商品合計¥5,000・消費税¥500・総合計¥5,500が表示される', () => {
      const cart = createMockCart({
        items: [
          createMockCartItem({ productId: '550e8400-e29b-41d4-a716-446655440001', productName: '商品A', price: 1000, quantity: 2 }),
          createMockCartItem({ productId: '550e8400-e29b-41d4-a716-446655440002', productName: '商品B', price: 3000, quantity: 1 }),
        ],
        subtotal: 5000,
        tax: 500,
        total: 5500,
        itemCount: 3,
      });
      render(<CartView cart={cart} />);
      expect(screen.getByTestId('cart-subtotal')).toHaveTextContent('¥5,000');
      expect(screen.getByTestId('cart-tax')).toHaveTextContent('¥500');
      expect(screen.getByTestId('cart-total')).toHaveTextContent('¥5,500');
    });
  });

  describe('AC-3: 空カートの表示', () => {
    // 空カートの「カートに商品がありません」メッセージと商品一覧導線は
    // DataView（page.tsx レベル）の emptyCheck + Empty コンポーネントが担当する。
    // CartView は DataView が空でないと判定した場合にのみレンダリングされるため、
    // CartView 自体は空カートを受け取ることを想定しない。
    // AC-3 の UI 検証は E2E テスト（ページレベル）で実施する。
    it('Then: 空アイテムのカートでも合計金額が表示される', () => {
      const cart = createMockCart({ items: [], subtotal: 0, tax: 0, total: 0, itemCount: 0 });
      render(<CartView cart={cart} />);
      // 合計セクションが存在すること（0円表示）
      expect(screen.getByText('商品数: 0点')).toBeInTheDocument();
    });
  });
});
