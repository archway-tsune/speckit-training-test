/** US2: 商品詳細表示 — getProductById ユースケース単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ProductRepository, Product } from '@/contracts/catalog';
import { getProductById, type CatalogContext } from '@/domains/catalog/api';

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

describe('getProductById — US2: 商品詳細表示', () => {
  let repository: ProductRepository;
  let context: CatalogContext;

  beforeEach(() => {
    repository = createMockRepository();
    context = { session: createMockSession(), repository };
  });

  describe('AC-1: 在庫のある公開中商品の詳細表示', () => {
    it('Then: 商品画像・商品名・価格・説明文・在庫数を含む商品情報を返す', async () => {
      const product = createMockProduct({
        name: 'E2Eテスト商品',
        price: 3000,
        description: 'E2Eテスト用のデモ商品です。',
        imageUrl: 'https://picsum.photos/seed/test/400/400',
        stock: 10,
      });
      vi.mocked(repository.findById).mockResolvedValue(product);

      const result = await getProductById({ id: product.id }, context);
      expect(result.name).toBe('E2Eテスト商品');
      expect(result.price).toBe(3000);
      expect(result.description).toBe('E2Eテスト用のデモ商品です。');
      expect(result.imageUrl).toBe('https://picsum.photos/seed/test/400/400');
      expect(result.stock).toBe(10);
    });

    it('Then: findById に正しい ID を渡す', async () => {
      const product = createMockProduct();
      vi.mocked(repository.findById).mockResolvedValue(product);

      await getProductById({ id: product.id }, context);
      expect(repository.findById).toHaveBeenCalledWith(product.id);
    });
  });

  describe('AC-5: 存在しない商品ID', () => {
    it('Then: NotFoundError をスローする（商品が見つかりません）', async () => {
      vi.mocked(repository.findById).mockResolvedValue(null);

      await expect(
        getProductById({ id: '550e8400-e29b-41d4-a716-446655440999' }, context)
      ).rejects.toThrow('商品が見つかりません');
    });
  });

  describe('FR-015: buyer は published 商品のみ閲覧可能', () => {
    it('Then: draft 商品に buyer がアクセスすると NotFoundError をスローする', async () => {
      const draftProduct = createMockProduct({ status: 'draft' });
      vi.mocked(repository.findById).mockResolvedValue(draftProduct);

      await expect(
        getProductById({ id: draftProduct.id }, context)
      ).rejects.toThrow('商品が見つかりません');
    });

    it('Then: admin は draft 商品も閲覧できる', async () => {
      const draftProduct = createMockProduct({ status: 'draft' });
      vi.mocked(repository.findById).mockResolvedValue(draftProduct);
      const adminContext = { session: createMockSession('admin'), repository };

      const result = await getProductById({ id: draftProduct.id }, adminContext);
      expect(result.id).toBe(draftProduct.id);
    });
  });
});
