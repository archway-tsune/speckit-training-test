/** US2: 商品新規登録 — API 統合テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  CreateProductInputSchema,
  CreateProductOutputSchema,
} from '@/contracts/product';
import type { ProductReadRepository, Product } from '@/contracts/catalog';
import type { ProductWriteRepository } from '@/contracts/product';
import { createProduct, type ProductContext } from '@/domains/product/api';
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

describe('createProduct 契約検証 — US2', () => {
  let readRepository: ProductReadRepository;
  let writeRepository: ProductWriteRepository;
  let context: ProductContext;

  beforeEach(() => {
    readRepository = createMockReadRepository();
    writeRepository = createMockWriteRepository();
    context = { session: createMockSession('admin'), readRepository, writeRepository };
  });

  it('入力スキーマ: 必須項目のみで有効', () => {
    const result = CreateProductInputSchema.parse({ name: 'テスト商品', price: 1000 });
    expect(result.name).toBe('テスト商品');
    expect(result.price).toBe(1000);
    expect(result.stock).toBe(0);
  });

  it('入力スキーマ: 全フィールド指定で有効', () => {
    const result = CreateProductInputSchema.parse({
      name: 'フル入力商品',
      price: 5000,
      description: '詳細説明',
      imageUrl: 'https://example.com/image.jpg',
      stock: 50,
    });
    expect(result.description).toBe('詳細説明');
    expect(result.imageUrl).toBe('https://example.com/image.jpg');
    expect(result.stock).toBe(50);
  });

  it('入力スキーマ: 商品名が空の場合はエラー', () => {
    expect(() => CreateProductInputSchema.parse({ name: '', price: 1000 })).toThrow(ZodError);
  });

  it('入力スキーマ: 価格が負の場合はエラー', () => {
    expect(() => CreateProductInputSchema.parse({ name: 'テスト', price: -1 })).toThrow(ZodError);
  });

  it('出力スキーマ: createProduct の結果が CreateProductOutputSchema に準拠する', async () => {
    const created: Product = {
      id: '550e8400-e29b-41d4-a716-446655440099',
      name: 'テスト商品',
      price: 1000,
      description: undefined,
      imageUrl: undefined,
      stock: 0,
      status: 'draft',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    vi.mocked(writeRepository.create).mockResolvedValue(created);
    const result = await createProduct({ name: 'テスト商品', price: 1000 }, context);
    const parsed = CreateProductOutputSchema.parse(result);
    expect(parsed.status).toBe('draft');
    expect(parsed.name).toBe('テスト商品');
  });

  it('buyer 権限ユーザーはアクセスが拒否される', async () => {
    const buyerContext = { ...context, session: createMockSession('buyer') };
    await expect(createProduct({ name: 'テスト', price: 100 }, buyerContext)).rejects.toThrow(ForbiddenError);
  });
});
