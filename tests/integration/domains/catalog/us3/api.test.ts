/** US3: 商品検索 — API 統合テスト */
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

describe('Catalog API 統合テスト — US3: 商品検索', () => {
  let repository: ProductRepository;
  let context: CatalogContext;

  beforeEach(() => {
    repository = createMockRepository();
    context = { session: createMockSession(), repository };
  });

  describe('入力スキーマ検証', () => {
    it('keyword パラメータがスキーマで受け付けられる', () => {
      const parsed = GetProductsInputSchema.parse({ keyword: 'Tシャツ' });
      expect(parsed.keyword).toBe('Tシャツ');
    });

    it('keyword なしでもバリデーションが通る', () => {
      const parsed = GetProductsInputSchema.parse({});
      expect(parsed.keyword).toBeUndefined();
    });
  });

  describe('出力スキーマ検証', () => {
    it('keyword 検索結果が出力スキーマに準拠する', async () => {
      const matchingProducts = [
        createMockProduct({ id: '550e8400-e29b-41d4-a716-446655440001', name: 'ミニマルTシャツ' }),
      ];
      vi.mocked(repository.findAll).mockResolvedValue(matchingProducts);
      vi.mocked(repository.count).mockResolvedValue(1);

      const result = await getProducts({ page: 1, limit: 12, keyword: 'Tシャツ' }, context);
      const validated = GetProductsOutputSchema.parse(result);
      expect(validated.products).toHaveLength(1);
      expect(validated.products[0].name).toBe('ミニマルTシャツ');
    });
  });

  describe('AC-1: キーワード検索', () => {
    it('keyword がリポジトリの findAll と count に渡される', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(0);

      await getProducts({ page: 1, limit: 12, keyword: 'レザー' }, context);
      expect(repository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ keyword: 'レザー', status: 'published' })
      );
      expect(repository.count).toHaveBeenCalledWith('published', 'レザー');
    });
  });

  describe('AC-2: 検索結果が空の場合', () => {
    it('空のリストとページネーション情報を返す', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(0);

      const result = await getProducts({ page: 1, limit: 12, keyword: '存在しないキーワード' }, context);
      expect(result.products).toHaveLength(0);
      expect(result.pagination.total).toBe(0);
      expect(result.pagination.totalPages).toBe(0);
    });
  });

  describe('AC-4: 検索結果のページネーション', () => {
    it('検索結果にもページネーションが適用される', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(25);

      const result = await getProducts({ page: 1, limit: 12, keyword: 'コットン' }, context);
      expect(result.pagination.totalPages).toBe(3);
    });
  });
});
