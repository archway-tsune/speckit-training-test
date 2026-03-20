/** US3: 商品検索 — getProducts(keyword) ユースケース単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ProductRepository, Product } from '@/contracts/catalog';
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

describe('getProducts(keyword) — US3: 商品検索', () => {
  let repository: ProductRepository;
  let context: CatalogContext;

  beforeEach(() => {
    repository = createMockRepository();
    context = { session: createMockSession(), repository };
  });

  describe('AC-1: キーワード検索で一致する商品のみ表示', () => {
    it('Then: keyword パラメータがリポジトリに渡される', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(0);

      await getProducts({ page: 1, limit: 12, keyword: 'Tシャツ' }, context);
      expect(repository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ keyword: 'Tシャツ' })
      );
    });

    it('Then: keyword が count にも渡される', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(0);

      await getProducts({ page: 1, limit: 12, keyword: 'Tシャツ' }, context);
      expect(repository.count).toHaveBeenCalledWith('published', 'Tシャツ');
    });

    it('Then: 一致する商品のみが結果に含まれる', async () => {
      const matchingProducts = [
        createMockProduct({ id: '550e8400-e29b-41d4-a716-446655440001', name: 'ミニマルTシャツ' }),
      ];
      vi.mocked(repository.findAll).mockResolvedValue(matchingProducts);
      vi.mocked(repository.count).mockResolvedValue(1);

      const result = await getProducts({ page: 1, limit: 12, keyword: 'Tシャツ' }, context);
      expect(result.products).toHaveLength(1);
      expect(result.products[0].name).toBe('ミニマルTシャツ');
    });
  });

  describe('AC-2: 一致する商品がない場合', () => {
    it('Then: 空の商品リストを返す', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(0);

      const result = await getProducts({ page: 1, limit: 12, keyword: '存在しないキーワード' }, context);
      expect(result.products).toHaveLength(0);
      expect(result.pagination.total).toBe(0);
    });
  });

  describe('AC-4: 検索結果にもページネーションが適用される', () => {
    it('Then: 検索結果の totalPages が正しく計算される', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(25);

      const result = await getProducts({ page: 1, limit: 12, keyword: 'コットン' }, context);
      expect(result.pagination.totalPages).toBe(3);
      expect(result.pagination.total).toBe(25);
    });
  });
});
