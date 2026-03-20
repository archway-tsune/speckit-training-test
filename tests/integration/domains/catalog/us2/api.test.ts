/** US2: 商品詳細表示 — API 統合テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  GetProductByIdInputSchema,
  GetProductByIdOutputSchema,
  type ProductRepository,
  type Product,
} from '@/contracts/catalog';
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

describe('Catalog API 統合テスト — US2: 商品詳細表示', () => {
  let repository: ProductRepository;
  let context: CatalogContext;

  beforeEach(() => {
    repository = createMockRepository();
    context = { session: createMockSession(), repository };
  });

  describe('入力スキーマ検証', () => {
    it('UUID 形式の ID を受け付ける', () => {
      const parsed = GetProductByIdInputSchema.parse({ id: '550e8400-e29b-41d4-a716-446655440000' });
      expect(parsed.id).toBe('550e8400-e29b-41d4-a716-446655440000');
    });

    it('不正な ID 形式を拒否する', () => {
      expect(() => GetProductByIdInputSchema.parse({ id: 'invalid' })).toThrow('Invalid uuid');
    });
  });

  describe('出力スキーマ検証', () => {
    it('出力スキーマに準拠した商品を返す', async () => {
      const product = createMockProduct();
      vi.mocked(repository.findById).mockResolvedValue(product);

      const result = await getProductById({ id: product.id }, context);
      const validated = GetProductByIdOutputSchema.parse(result);
      expect(validated.id).toBe(product.id);
      expect(validated.name).toBe('テスト商品');
      expect(validated.price).toBe(1000);
      expect(validated.stock).toBe(10);
    });
  });

  describe('AC-1: 公開中商品の詳細取得', () => {
    it('published 商品の全フィールドが取得できる', async () => {
      const product = createMockProduct({
        name: 'E2Eテスト商品',
        price: 3000,
        description: 'E2Eテスト用のデモ商品です。',
        stock: 10,
      });
      vi.mocked(repository.findById).mockResolvedValue(product);

      const result = await getProductById({ id: product.id }, context);
      expect(result.name).toBe('E2Eテスト商品');
      expect(result.price).toBe(3000);
      expect(result.description).toBe('E2Eテスト用のデモ商品です。');
      expect(result.stock).toBe(10);
    });
  });

  describe('AC-5: 存在しない商品', () => {
    it('存在しない ID で NotFoundError をスローする', async () => {
      vi.mocked(repository.findById).mockResolvedValue(null);

      await expect(
        getProductById({ id: '550e8400-e29b-41d4-a716-446655440999' }, context)
      ).rejects.toThrow('商品が見つかりません');
    });
  });

  describe('FR-006: 認証なしでアクセス可能', () => {
    it('buyer ロールで published 商品を取得できる', async () => {
      const product = createMockProduct();
      vi.mocked(repository.findById).mockResolvedValue(product);

      const result = await getProductById({ id: product.id }, context);
      expect(result.id).toBe(product.id);
    });

    it('buyer が draft 商品にアクセスすると NotFoundError', async () => {
      const draftProduct = createMockProduct({ status: 'draft' });
      vi.mocked(repository.findById).mockResolvedValue(draftProduct);

      await expect(
        getProductById({ id: draftProduct.id }, context)
      ).rejects.toThrow('商品が見つかりません');
    });
  });
});
