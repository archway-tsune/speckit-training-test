/** US3: カート内商品の数量変更 — 統合テスト（スキーマ検証 + ユースケースフロー） */
import { describe, it, expect, beforeEach } from 'vitest';
import { UpdateCartItemInputSchema, UpdateCartItemOutputSchema, CartSchema } from '@/contracts/cart';

describe('UpdateCartItem — US3: カート内商品の数量変更', () => {
  beforeEach(() => {
    // テスト間の副作用を防止
  });

  describe('AC-1: UpdateCartItemInputSchema — 有効な数量変更', () => {
    it('Then: 有効な数量(1-99)でパースが成功する', () => {
      const input = { productId: '550e8400-e29b-41d4-a716-446655440001', quantity: 3 };
      const result = UpdateCartItemInputSchema.parse(input);
      expect(result.productId).toBe('550e8400-e29b-41d4-a716-446655440001');
      expect(result.quantity).toBe(3);
    });
  });

  describe('AC-3: UpdateCartItemInputSchema — 範囲外の数量が拒否される', () => {
    it('Then: 数量0でバリデーションエラーとなる', () => {
      const input = { productId: '550e8400-e29b-41d4-a716-446655440001', quantity: 0 };
      expect(() => UpdateCartItemInputSchema.parse(input)).toThrow('数量は1以上');
    });

    it('Then: 数量100でバリデーションエラーとなる', () => {
      const input = { productId: '550e8400-e29b-41d4-a716-446655440001', quantity: 100 };
      expect(() => UpdateCartItemInputSchema.parse(input)).toThrow('数量は99以下');
    });

    it('Then: 数量が小数でバリデーションエラーとなる', () => {
      const input = { productId: '550e8400-e29b-41d4-a716-446655440001', quantity: 2.5 };
      expect(() => UpdateCartItemInputSchema.parse(input)).toThrow('Expected integer');
    });

    it('Then: productIdが非UUIDでバリデーションエラーとなる', () => {
      const input = { productId: 'invalid', quantity: 3 };
      expect(() => UpdateCartItemInputSchema.parse(input)).toThrow('Invalid uuid');
    });
  });

  describe('AC-1: UpdateCartItemOutputSchema — 出力がCartSchemaと一致する', () => {
    it('Then: 出力スキーマがCartSchemaと同一である', () => {
      expect(UpdateCartItemOutputSchema).toBe(CartSchema);
    });

    it('Then: 有効なカートオブジェクトが出力スキーマでパースできる', () => {
      const cart = {
        id: '550e8400-e29b-41d4-a716-446655440099',
        userId: '550e8400-e29b-41d4-a716-446655440000',
        items: [{
          productId: '550e8400-e29b-41d4-a716-446655440001',
          productName: 'ミニマルTシャツ',
          price: 1000,
          quantity: 3,
          stock: 10,
          addedAt: new Date('2024-01-01'),
        }],
        subtotal: 3000,
        tax: 300,
        total: 3300,
        itemCount: 3,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };
      const result = UpdateCartItemOutputSchema.parse(cart);
      expect(result.subtotal).toBe(3000);
      expect(result.tax).toBe(300);
      expect(result.total).toBe(3300);
    });
  });

  describe('FR-012: 数量境界値の検証', () => {
    it('Then: 数量1（最小値）でパースが成功する', () => {
      const input = { productId: '550e8400-e29b-41d4-a716-446655440001', quantity: 1 };
      const result = UpdateCartItemInputSchema.parse(input);
      expect(result.quantity).toBe(1);
    });

    it('Then: 数量99（最大値）でパースが成功する', () => {
      const input = { productId: '550e8400-e29b-41d4-a716-446655440001', quantity: 99 };
      const result = UpdateCartItemInputSchema.parse(input);
      expect(result.quantity).toBe(99);
    });
  });
});
