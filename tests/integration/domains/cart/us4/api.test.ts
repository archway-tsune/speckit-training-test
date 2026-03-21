/** US4: カートから商品を削除 — 統合テスト（スキーマ検証） */
import { describe, it, expect, beforeEach } from 'vitest';
import { RemoveFromCartInputSchema, RemoveFromCartOutputSchema, CartSchema } from '@/contracts/cart';

describe('RemoveFromCart — US4: カートから商品を削除', () => {
  beforeEach(() => {
    // テスト間の副作用を防止
  });

  describe('RemoveFromCartInputSchema — 入力検証', () => {
    it('Then: 有効なUUID productIdでパースが成功する', () => {
      const input = { productId: '550e8400-e29b-41d4-a716-446655440001' };
      const result = RemoveFromCartInputSchema.parse(input);
      expect(result.productId).toBe('550e8400-e29b-41d4-a716-446655440001');
    });

    it('Then: 非UUID productIdでバリデーションエラーとなる', () => {
      const input = { productId: 'invalid' };
      expect(() => RemoveFromCartInputSchema.parse(input)).toThrow('Invalid uuid');
    });

    it('Then: productId未指定でバリデーションエラーとなる', () => {
      const input = {};
      expect(() => RemoveFromCartInputSchema.parse(input)).toThrow('Required');
    });
  });

  describe('RemoveFromCartOutputSchema — 出力検証', () => {
    it('Then: 出力スキーマがCartSchemaと同一である', () => {
      expect(RemoveFromCartOutputSchema).toBe(CartSchema);
    });

    it('Then: 削除後の空カートが出力スキーマでパースできる', () => {
      const cart = {
        id: '550e8400-e29b-41d4-a716-446655440099',
        userId: '550e8400-e29b-41d4-a716-446655440000',
        items: [],
        subtotal: 0,
        tax: 0,
        total: 0,
        itemCount: 0,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };
      const result = RemoveFromCartOutputSchema.parse(cart);
      expect(result.items).toHaveLength(0);
      expect(result.subtotal).toBe(0);
    });

    it('Then: 削除後に残存アイテムがあるカートが出力スキーマでパースできる', () => {
      const cart = {
        id: '550e8400-e29b-41d4-a716-446655440099',
        userId: '550e8400-e29b-41d4-a716-446655440000',
        items: [{
          productId: '550e8400-e29b-41d4-a716-446655440002',
          productName: 'レザーウォレット',
          price: 12800,
          quantity: 1,
          stock: 8,
          addedAt: new Date('2024-01-01'),
        }],
        subtotal: 12800,
        tax: 1280,
        total: 14080,
        itemCount: 1,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };
      const result = RemoveFromCartOutputSchema.parse(cart);
      expect(result.items).toHaveLength(1);
      expect(result.subtotal).toBe(12800);
      expect(result.tax).toBe(1280);
      expect(result.total).toBe(14080);
    });
  });
});
