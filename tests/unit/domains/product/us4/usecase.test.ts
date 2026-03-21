/** US4: 商品削除 — deleteProduct ユースケース単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ProductReadRepository, Product } from '@/contracts/catalog';
import type { ProductWriteRepository } from '@/contracts/product';
import { deleteProduct, type ProductContext } from '@/domains/product/api';
import { ForbiddenError } from '@/foundation/auth/authorize';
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

describe('deleteProduct — US4: 商品削除', () => {
  let readRepository: ProductReadRepository;
  let writeRepository: ProductWriteRepository;
  let context: ProductContext;

  beforeEach(() => {
    readRepository = createMockReadRepository();
    writeRepository = createMockWriteRepository();
    context = { session: createMockSession('admin'), readRepository, writeRepository };
  });

  describe('Given: 管理者が商品一覧を表示している', () => {
    describe('When: 商品の削除を確認して実行する', () => {
      it('Then: 商品が削除される（success: true）（AC-2）', async () => {
        vi.mocked(readRepository.findById).mockResolvedValue(sampleProduct);
        vi.mocked(writeRepository.delete).mockResolvedValue(undefined);
        const result = await deleteProduct({ id: sampleProduct.id }, context);
        expect(result.success).toBe(true);
        expect(writeRepository.delete).toHaveBeenCalledWith(sampleProduct.id);
      });
    });

    describe('When: 存在しない商品IDで削除する', () => {
      it('Then: NotFoundError が発生する', async () => {
        vi.mocked(readRepository.findById).mockResolvedValue(null);
        await expect(
          deleteProduct({ id: '550e8400-e29b-41d4-a716-446655440099' }, context)
        ).rejects.toThrow(NotFoundError);
        expect(writeRepository.delete).not.toHaveBeenCalled();
      });
    });
  });

  describe('Given: buyer権限のユーザーがログインしている', () => {
    it('Then: アクセスが拒否される', async () => {
      const buyerContext = { ...context, session: createMockSession('buyer') };
      await expect(deleteProduct({ id: sampleProduct.id }, buyerContext)).rejects.toThrow(ForbiddenError);
    });
  });
});
