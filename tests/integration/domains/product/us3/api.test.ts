/** US3: 商品編集 — API 統合テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  GetAdminProductByIdInputSchema,
  GetAdminProductByIdOutputSchema,
  UpdateProductInputSchema,
  UpdateProductOutputSchema,
} from '@/contracts/product';
import type { ProductReadRepository, Product } from '@/contracts/catalog';
import type { ProductWriteRepository } from '@/contracts/product';
import { getProduct, updateProduct, type ProductContext } from '@/domains/product/api';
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

describe('getProduct / updateProduct 契約検証 — US3', () => {
  let readRepository: ProductReadRepository;
  let writeRepository: ProductWriteRepository;
  let context: ProductContext;

  beforeEach(() => {
    readRepository = createMockReadRepository();
    writeRepository = createMockWriteRepository();
    context = { session: createMockSession('admin'), readRepository, writeRepository };
  });

  it('GetAdminProductByIdInputSchema: 有効な UUID で成功', () => {
    const result = GetAdminProductByIdInputSchema.parse({ id: sampleProduct.id });
    expect(result.id).toBe(sampleProduct.id);
  });

  it('GetAdminProductByIdInputSchema: 無効な UUID でエラー', () => {
    expect(() => GetAdminProductByIdInputSchema.parse({ id: 'invalid' })).toThrow(ZodError);
  });

  it('出力スキーマ: getProduct の結果が GetAdminProductByIdOutputSchema に準拠する', async () => {
    vi.mocked(readRepository.findById).mockResolvedValue(sampleProduct);
    const result = await getProduct({ id: sampleProduct.id }, context);
    const parsed = GetAdminProductByIdOutputSchema.parse(result);
    expect(parsed.name).toBe('E2Eテスト商品');
    expect(parsed.price).toBe(3000);
    expect(parsed.description).toBe('E2Eテスト用のデモ商品です。');
    expect(parsed.imageUrl).toBe('https://picsum.photos/seed/test/400/400');
    expect(parsed.stock).toBe(10);
  });

  it('UpdateProductInputSchema: 部分更新（price のみ）で有効', () => {
    const result = UpdateProductInputSchema.parse({ id: sampleProduct.id, price: 2000 });
    expect(result.price).toBe(2000);
    expect(result.name).toBeUndefined();
  });

  it('UpdateProductInputSchema: name 空文字でエラー', () => {
    expect(() => UpdateProductInputSchema.parse({ id: sampleProduct.id, name: '' })).toThrow(ZodError);
  });

  it('出力スキーマ: updateProduct の結果が UpdateProductOutputSchema に準拠する', async () => {
    vi.mocked(readRepository.findById).mockResolvedValue(sampleProduct);
    const updated = { ...sampleProduct, price: 2000, updatedAt: new Date() };
    vi.mocked(writeRepository.update).mockResolvedValue(updated);
    const result = await updateProduct({ id: sampleProduct.id, price: 2000 }, context);
    const parsed = UpdateProductOutputSchema.parse(result);
    expect(parsed.price).toBe(2000);
    expect(parsed.name).toBe('E2Eテスト商品');
  });

  it('buyer 権限ユーザーは getProduct でアクセスが拒否される', async () => {
    const buyerContext = { ...context, session: createMockSession('buyer') };
    await expect(getProduct({ id: sampleProduct.id }, buyerContext)).rejects.toThrow(ForbiddenError);
  });

  it('buyer 権限ユーザーは updateProduct でアクセスが拒否される', async () => {
    const buyerContext = { ...context, session: createMockSession('buyer') };
    await expect(
      updateProduct({ id: sampleProduct.id, price: 2000 }, buyerContext)
    ).rejects.toThrow(ForbiddenError);
  });
});
