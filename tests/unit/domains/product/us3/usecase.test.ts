/** US3: 商品編集 — getProduct / updateProduct ユースケース単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ProductReadRepository, Product } from '@/contracts/catalog';
import type { ProductWriteRepository } from '@/contracts/product';
import { getProduct, updateProduct, type ProductContext } from '@/domains/product/api';
import { ForbiddenError } from '@/foundation/auth/authorize';
import { ValidationError } from '@/foundation/validation/runtime';
import { NotFoundError } from '@/foundation/errors/domain-errors';

function createMockReadRepository(): ProductReadRepository {
  return {
    findAll: vi.fn(),
    findById: vi.fn(),
    count: vi.fn(),
  };
}

function createMockWriteRepository(): ProductWriteRepository {
  return {
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
}

function createMockSession(role: 'buyer' | 'admin' = 'admin') {
  return { userId: '550e8400-e29b-41d4-a716-446655440000', role, expiresAt: new Date(Date.now() + 3600000) };
}

const sampleProduct: Product = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'E2Eテスト商品',
  price: 3000,
  description: 'E2Eテスト用のデモ商品です。',
  imageUrl: 'https://picsum.photos/seed/test/400/400',
  stock: 10,
  status: 'published',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

describe('getProduct / updateProduct — US3: 商品編集', () => {
  let readRepository: ProductReadRepository;
  let writeRepository: ProductWriteRepository;
  let context: ProductContext;

  beforeEach(() => {
    readRepository = createMockReadRepository();
    writeRepository = createMockWriteRepository();
    context = { session: createMockSession('admin'), readRepository, writeRepository };
  });

  describe('getProduct — Given: 商品が存在する', () => {
    describe('When: 管理者がその商品の編集ページを開く', () => {
      it('Then: 既存の商品データが全フィールド返される（AC-1）', async () => {
        vi.mocked(readRepository.findById).mockResolvedValue(sampleProduct);
        const result = await getProduct({ id: sampleProduct.id }, context);
        expect(result.name).toBe('E2Eテスト商品');
        expect(result.price).toBe(3000);
        expect(result.description).toBe('E2Eテスト用のデモ商品です。');
        expect(result.imageUrl).toBe('https://picsum.photos/seed/test/400/400');
        expect(result.stock).toBe(10);
      });
    });

    describe('When: 存在しない商品IDで取得する', () => {
      it('Then: NotFoundError が発生する（AC-5）', async () => {
        vi.mocked(readRepository.findById).mockResolvedValue(null);
        await expect(
          getProduct({ id: '550e8400-e29b-41d4-a716-446655440099' }, context)
        ).rejects.toThrow(NotFoundError);
      });
    });
  });

  describe('updateProduct — Given: 管理者が商品編集ページで変更する', () => {
    describe('When: 価格のみ変更して保存する', () => {
      it('Then: 価格が更新され、他のフィールドは変更されない（AC-2 部分更新）', async () => {
        vi.mocked(readRepository.findById).mockResolvedValue(sampleProduct);
        const updated = { ...sampleProduct, price: 2000, updatedAt: new Date() };
        vi.mocked(writeRepository.update).mockResolvedValue(updated);
        const result = await updateProduct(
          { id: sampleProduct.id, price: 2000 },
          context
        );
        expect(result.price).toBe(2000);
        expect(result.name).toBe('E2Eテスト商品');
        expect(result.stock).toBe(10);
        // writeRepository.update が price のみ渡されることを確認
        expect(writeRepository.update).toHaveBeenCalledWith(
          sampleProduct.id,
          expect.objectContaining({ price: 2000 })
        );
      });
    });

    describe('When: 商品名を空にして保存する', () => {
      it('Then: バリデーションエラーが発生し変更は保存されない（AC-3）', async () => {
        await expect(
          updateProduct({ id: sampleProduct.id, name: '' }, context)
        ).rejects.toThrow(ValidationError);
        expect(writeRepository.update).not.toHaveBeenCalled();
      });
    });

    describe('When: 存在しない商品IDで更新する', () => {
      it('Then: NotFoundError が発生する（AC-5）', async () => {
        vi.mocked(readRepository.findById).mockResolvedValue(null);
        await expect(
          updateProduct({ id: '550e8400-e29b-41d4-a716-446655440099', price: 2000 }, context)
        ).rejects.toThrow(NotFoundError);
      });
    });
  });

  describe('Given: buyer権限のユーザーがログインしている', () => {
    it('Then: getProduct でアクセスが拒否される', async () => {
      const buyerContext = { ...context, session: createMockSession('buyer') };
      await expect(getProduct({ id: sampleProduct.id }, buyerContext)).rejects.toThrow(ForbiddenError);
    });

    it('Then: updateProduct でアクセスが拒否される', async () => {
      const buyerContext = { ...context, session: createMockSession('buyer') };
      await expect(
        updateProduct({ id: sampleProduct.id, price: 2000 }, buyerContext)
      ).rejects.toThrow(ForbiddenError);
    });
  });
});
