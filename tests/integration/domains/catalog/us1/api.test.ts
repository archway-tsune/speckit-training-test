/** US1: 商品一覧表示 — API 統合テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  GetProductsInputSchema,
  GetProductsOutputSchema,
  type ProductRepository,
  type Product,
} from '@/contracts/catalog';
import { getProducts, type CatalogContext } from '@/domains/catalog/api';

function createMockRepository(): ProductRepository {
  return {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  };
}

function createMockSession(role: 'buyer' | 'admin' = 'buyer') {
  return { userId: '550e8400-e29b-41d4-a716-446655440000', role, expiresAt: new Date(Date.now() + 3600000) };
}

function createMockProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'テスト商品',
    price: 1000,
    description: '商品の説明',
    imageUrl: 'https://picsum.photos/seed/test/400/400',
    stock: 10,
    status: 'published',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
}

describe('Catalog API 統合テスト — US1: 商品一覧表示', () => {
  let repository: ProductRepository;
  let context: CatalogContext;

  beforeEach(() => {
    repository = createMockRepository();
    context = { session: createMockSession(), repository };
  });

  describe('入力スキーマ検証', () => {
    it('入力スキーマに準拠したリクエストを処理できる', async () => {
      const validatedInput = GetProductsInputSchema.parse({ page: '1', limit: '12' });
      vi.mocked(repository.findAll).mockResolvedValue([createMockProduct()]);
      vi.mocked(repository.count).mockResolvedValue(1);
      const result = await getProducts(validatedInput, context);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(12);
    });

    it('limit のデフォルト値が 12 である', () => {
      const parsed = GetProductsInputSchema.parse({});
      expect(parsed.limit).toBe(12);
    });
  });

  describe('出力スキーマ検証', () => {
    it('出力スキーマに準拠したレスポンスを返す', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([createMockProduct()]);
      vi.mocked(repository.count).mockResolvedValue(1);
      const result = await getProducts({ page: 1, limit: 12 }, context);
      const validated = GetProductsOutputSchema.parse(result);
      expect(validated.products).toHaveLength(1);
      expect(validated.products[0].stock).toBe(10);
      expect(validated.pagination.total).toBe(1);
    });
  });

  describe('ページネーション計算', () => {
    it('15件を12件/ページで2ページに分割する', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(15);
      const result = await getProducts({ page: 1, limit: 12 }, context);
      expect(result.pagination.totalPages).toBe(2);
      expect(result.pagination.total).toBe(15);
    });

    it('2ページ目のオフセットが正しい', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(15);
      await getProducts({ page: 2, limit: 12 }, context);
      expect(repository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ offset: 12 })
      );
    });
  });

  describe('認可フロー', () => {
    it('buyer は published 商品のみ取得できる', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(0);
      await getProducts({ page: 1, limit: 12, status: 'draft' }, { session: createMockSession('buyer'), repository });
      expect(repository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'published' })
      );
    });
  });
});
