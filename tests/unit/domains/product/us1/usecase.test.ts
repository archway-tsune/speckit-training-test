/** US1: 商品一覧表示とステータス変更 — listProducts, updateProduct ユースケース単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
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

describe('listProducts — US1: 商品一覧表示', () => {
  let readRepository: ProductReadRepository;
  let writeRepository: ProductWriteRepository;
  let context: ProductContext;

  beforeEach(() => {
    readRepository = createMockReadRepository();
    writeRepository = createMockWriteRepository();
    context = { session: createMockSession('admin'), readRepository, writeRepository };
  });

  describe('Given: 管理者がログインしている', () => {
    describe('When: 商品一覧を取得する', () => {
      it('Then: 全商品がページネーション付きで返される', async () => {
        const products = [
          createMockProduct(),
          createMockProduct({ id: '550e8400-e29b-41d4-a716-446655440001', name: 'ミニマルTシャツ', price: 4980 }),
        ];
        vi.mocked(readRepository.findAll).mockResolvedValue(products);
        vi.mocked(readRepository.count).mockResolvedValue(2);
        const result = await listProducts({ page: 1, limit: 20 }, context);
        expect(result.products).toHaveLength(2);
        expect(result.pagination.total).toBe(2);
        expect(result.pagination.page).toBe(1);
        expect(result.pagination.limit).toBe(20);
      });

      it('Then: 各商品に商品名・価格・在庫数・ステータスが含まれる', async () => {
        const product = createMockProduct();
        vi.mocked(readRepository.findAll).mockResolvedValue([product]);
        vi.mocked(readRepository.count).mockResolvedValue(1);
        const result = await listProducts({ page: 1, limit: 20 }, context);
        expect(result.products[0].name).toBe('E2Eテスト商品');
        expect(result.products[0].price).toBe(3000);
        expect(result.products[0].stock).toBe(10);
        expect(result.products[0].status).toBe('published');
      });
    });

    describe('When: 21件以上の商品がある場合', () => {
      it('Then: 1ページあたり20件で表示される', async () => {
        vi.mocked(readRepository.findAll).mockResolvedValue(Array(20).fill(null).map((_, i) => createMockProduct({ id: `550e8400-e29b-41d4-a716-44665544${String(i).padStart(4, '0')}` })));
        vi.mocked(readRepository.count).mockResolvedValue(25);
        const result = await listProducts({ page: 1, limit: 20 }, context);
        expect(result.products).toHaveLength(20);
        expect(result.pagination.totalPages).toBe(2);
      });
    });
  });

  describe('Given: buyer権限のユーザーがログインしている', () => {
    describe('When: 商品管理ページにアクセスする', () => {
      it('Then: アクセスが拒否される', async () => {
        const buyerContext = { ...context, session: createMockSession('buyer') };
        await expect(listProducts({ page: 1, limit: 20 }, buyerContext)).rejects.toThrow(ForbiddenError);
      });
    });
  });
});

describe('updateProduct (ステータス変更) — US1', () => {
  let readRepository: ProductReadRepository;
  let writeRepository: ProductWriteRepository;
  let context: ProductContext;

  beforeEach(() => {
    readRepository = createMockReadRepository();
    writeRepository = createMockWriteRepository();
    context = { session: createMockSession('admin'), readRepository, writeRepository };
  });

  describe('Given: 商品一覧が表示されている', () => {
    describe('When: ステータスドロップダウンを「公開中」に変更する', () => {
      it('Then: その商品のステータスが「公開中」に更新される', async () => {
        const existing = createMockProduct({ status: 'draft' });
        const updated = { ...existing, status: 'published' as const };
        vi.mocked(readRepository.findById).mockResolvedValue(existing);
        vi.mocked(writeRepository.update).mockResolvedValue(updated);
        const result = await updateProduct({ id: existing.id, status: 'published' }, context);
        expect(result.status).toBe('published');
        expect(writeRepository.update).toHaveBeenCalledWith(existing.id, expect.objectContaining({ status: 'published' }));
      });
    });
  });
});
