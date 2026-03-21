/** US4: 商品削除 — API 統合テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  DeleteProductInputSchema,
  DeleteProductOutputSchema,
} from '@/contracts/product';
import type { ProductReadRepository, Product } from '@/contracts/catalog';
import type { ProductWriteRepository } from '@/contracts/product';
import { deleteProduct, type ProductContext } from '@/domains/product/api';
import { ForbiddenError } from '@/foundation/auth/authorize';
import { ZodError } from 'zod';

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

describe('deleteProduct 契約検証 — US4', () => {
  let readRepository: ProductReadRepository;
  let writeRepository: ProductWriteRepository;
  let context: ProductContext;

  beforeEach(() => {
    readRepository = createMockReadRepository();
    writeRepository = createMockWriteRepository();
    context = { session: createMockSession('admin'), readRepository, writeRepository };
  });

  it('DeleteProductInputSchema: 有効な UUID で成功', () => {
    const result = DeleteProductInputSchema.parse({ id: sampleProduct.id });
    expect(result.id).toBe(sampleProduct.id);
  });

  it('DeleteProductInputSchema: 無効な UUID でエラー', () => {
    expect(() => DeleteProductInputSchema.parse({ id: 'invalid' })).toThrow(ZodError);
  });

  it('出力スキーマ: deleteProduct の結果が DeleteProductOutputSchema に準拠する', async () => {
    vi.mocked(readRepository.findById).mockResolvedValue(sampleProduct);
    vi.mocked(writeRepository.delete).mockResolvedValue(undefined);
    const result = await deleteProduct({ id: sampleProduct.id }, context);
    const parsed = DeleteProductOutputSchema.parse(result);
    expect(parsed.success).toBe(true);
  });

  it('buyer 権限ユーザーはアクセスが拒否される', async () => {
    const buyerContext = { ...context, session: createMockSession('buyer') };
    await expect(deleteProduct({ id: sampleProduct.id }, buyerContext)).rejects.toThrow(ForbiddenError);
  });
});
