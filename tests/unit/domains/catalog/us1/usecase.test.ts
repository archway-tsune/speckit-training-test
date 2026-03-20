/** US1: 商品一覧表示 — getProducts ユースケース単体テスト */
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

describe('getProducts — US1: 商品一覧表示', () => {
  let repository: ProductRepository;
  let context: CatalogContext;

  beforeEach(() => {
    repository = createMockRepository();
    context = { session: createMockSession(), repository };
  });

  describe('AC-1: 商品がカード形式で表示される', () => {
    it('Then: 商品リストをページネーション付きで返す', async () => {
      const products = Array.from({ length: 5 }, (_, i) =>
        createMockProduct({ id: `550e8400-e29b-41d4-a716-44665544000${i}`, name: `商品${i + 1}` })
      );
      vi.mocked(repository.findAll).mockResolvedValue(products);
      vi.mocked(repository.count).mockResolvedValue(5);

      const result = await getProducts({ page: 1, limit: 12 }, context);
      expect(result.products).toHaveLength(5);
      expect(result.pagination.total).toBe(5);
      expect(result.pagination.page).toBe(1);
    });

    it('Then: 各商品に商品名・価格・画像URL・在庫数が含まれる', async () => {
      const product = createMockProduct();
      vi.mocked(repository.findAll).mockResolvedValue([product]);
      vi.mocked(repository.count).mockResolvedValue(1);

      const result = await getProducts({ page: 1, limit: 12 }, context);
      expect(result.products[0]).toMatchObject({
        name: 'テスト商品',
        price: 1000,
        imageUrl: 'https://picsum.photos/seed/test/400/400',
        stock: 10,
      });
    });
  });

  describe('AC-2: 12件表示とページネーション', () => {
    it('Then: limit=12 で呼び出す', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(15);

      await getProducts({ page: 1, limit: 12 }, context);
      expect(repository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 12 })
      );
    });

    it('Then: ページネーション情報に totalPages が含まれる', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(15);

      const result = await getProducts({ page: 1, limit: 12 }, context);
      expect(result.pagination.totalPages).toBe(2);
    });
  });

  describe('AC-3: ページ送りで次の商品を閲覧できる', () => {
    it('Then: page=2 で offset 計算が正しい', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(15);

      await getProducts({ page: 2, limit: 12 }, context);
      expect(repository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ offset: 12, limit: 12 })
      );
    });
  });

  describe('AC-6: 認証なしでアクセス可能', () => {
    it('Then: buyer ロールで published のみフィルタされる', async () => {
      vi.mocked(repository.findAll).mockResolvedValue([]);
      vi.mocked(repository.count).mockResolvedValue(0);

      await getProducts({ page: 1, limit: 12 }, context);
      expect(repository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'published' })
      );
    });
  });
});
