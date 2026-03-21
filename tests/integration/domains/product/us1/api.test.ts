/** US1: 商品一覧表示とステータス変更 — API 統合テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  GetAdminProductsInputSchema,
  GetAdminProductsOutputSchema,
  UpdateProductInputSchema,
  UpdateProductOutputSchema,
} from '@/contracts/product';
import type { ProductReadRepository, Product } from '@/contracts/catalog';
import type { ProductWriteRepository } from '@/contracts/product';
import { listProducts, updateProduct, type ProductContext } from '@/domains/product/api';
import { ForbiddenError } from '@/foundation/auth/authorize';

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

function createMockProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'E2Eテスト商品',
    price: 3000,
    description: 'E2Eテスト用のデモ商品です。',
    imageUrl: 'https://picsum.photos/seed/test/400/400',
    stock: 10,
    status: 'published',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
}

describe('listProducts 契約検証 — US1', () => {
  let readRepository: ProductReadRepository;
  let writeRepository: ProductWriteRepository;
  let context: ProductContext;

  beforeEach(() => {
    readRepository = createMockReadRepository();
    writeRepository = createMockWriteRepository();
    context = { session: createMockSession('admin'), readRepository, writeRepository };
  });

  it('入力スキーマ: page と limit のデフォルト値が適用される', () => {
    const result = GetAdminProductsInputSchema.parse({});
    expect(result.page).toBe(1);
    expect(result.limit).toBe(20);
  });

  it('入力スキーマ: 文字列の page/limit が数値に変換される', () => {
    const result = GetAdminProductsInputSchema.parse({ page: '2', limit: '10' });
    expect(result.page).toBe(2);
    expect(result.limit).toBe(10);
  });

  it('出力スキーマ: listProducts の結果が GetAdminProductsOutputSchema に準拠する', async () => {
    const products = [createMockProduct()];
    vi.mocked(readRepository.findAll).mockResolvedValue(products);
    vi.mocked(readRepository.count).mockResolvedValue(1);
    const result = await listProducts({ page: 1, limit: 20 }, context);
    const parsed = GetAdminProductsOutputSchema.parse(result);
    expect(parsed.products).toHaveLength(1);
    expect(parsed.pagination.page).toBe(1);
    expect(parsed.pagination.total).toBe(1);
  });

  it('管理者は全ステータスの商品を取得できる', async () => {
    vi.mocked(readRepository.findAll).mockResolvedValue([]);
    vi.mocked(readRepository.count).mockResolvedValue(0);
    await listProducts({ page: 1, limit: 20 }, context);
    // 管理者はステータスフィルタなしで全商品を取得
    expect(readRepository.findAll).toHaveBeenCalledWith(expect.objectContaining({ offset: 0, limit: 20 }));
  });

  it('buyer 権限ユーザーはアクセスが拒否される', async () => {
    const buyerContext = { ...context, session: createMockSession('buyer') };
    await expect(listProducts({ page: 1, limit: 20 }, buyerContext)).rejects.toThrow(ForbiddenError);
  });
});

describe('updateProduct (ステータス変更) 契約検証 — US1', () => {
  let readRepository: ProductReadRepository;
  let writeRepository: ProductWriteRepository;
  let context: ProductContext;

  beforeEach(() => {
    readRepository = createMockReadRepository();
    writeRepository = createMockWriteRepository();
    context = { session: createMockSession('admin'), readRepository, writeRepository };
  });

  it('入力スキーマ: ステータスのみの部分更新が有効', () => {
    const result = UpdateProductInputSchema.parse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      status: 'published',
    });
    expect(result.status).toBe('published');
    expect(result.name).toBeUndefined();
  });

  it('出力スキーマ: updateProduct の結果が UpdateProductOutputSchema に準拠する', async () => {
    const existing = createMockProduct({ status: 'draft' });
    const updated = { ...existing, status: 'published' as const, updatedAt: new Date() };
    vi.mocked(readRepository.findById).mockResolvedValue(existing);
    vi.mocked(writeRepository.update).mockResolvedValue(updated);
    const result = await updateProduct({ id: existing.id, status: 'published' }, context);
    const parsed = UpdateProductOutputSchema.parse(result);
    expect(parsed.status).toBe('published');
  });
});
