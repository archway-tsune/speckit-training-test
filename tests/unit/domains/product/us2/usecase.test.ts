/** US2: 商品新規登録 — createProduct ユースケース単体テスト */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ProductReadRepository, Product } from '@/contracts/catalog';
import type { ProductWriteRepository } from '@/contracts/product';
import { createProduct, type ProductContext } from '@/domains/product/api';
import { ForbiddenError } from '@/foundation/auth/authorize';
import { ValidationError } from '@/foundation/validation/runtime';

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

describe('createProduct — US2: 商品新規登録', () => {
  let readRepository: ProductReadRepository;
  let writeRepository: ProductWriteRepository;
  let context: ProductContext;

  beforeEach(() => {
    readRepository = createMockReadRepository();
    writeRepository = createMockWriteRepository();
    context = { session: createMockSession('admin'), readRepository, writeRepository };
  });

  describe('Given: 管理者が商品登録ページを開いている', () => {
    describe('When: 必須項目を入力して登録する', () => {
      it('Then: 商品が「下書き」ステータスで作成される', async () => {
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
        expect(result.status).toBe('draft');
        expect(result.name).toBe('テスト商品');
        expect(result.price).toBe(1000);
      });

      it('Then: stock デフォルト 0 で作成される', async () => {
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
        await createProduct({ name: 'テスト商品', price: 1000 }, context);
        expect(writeRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({ stock: 0, status: 'draft' })
        );
      });
    });

    describe('When: 商品名を空にして登録する', () => {
      it('Then: バリデーションエラーが発生し商品は作成されない', async () => {
        await expect(createProduct({ name: '', price: 1000 }, context)).rejects.toThrow(ValidationError);
        expect(writeRepository.create).not.toHaveBeenCalled();
      });
    });

    describe('When: 価格に負の数値を入力して登録する', () => {
      it('Then: バリデーションエラーが発生し商品は作成されない', async () => {
        await expect(createProduct({ name: 'テスト商品', price: -1 }, context)).rejects.toThrow(ValidationError);
        expect(writeRepository.create).not.toHaveBeenCalled();
      });
    });

    describe('When: 全フィールドを入力して登録する', () => {
      it('Then: 全フィールドが保存された商品が作成される', async () => {
        const fullInput = {
          name: 'フル入力商品',
          price: 5000,
          description: '詳細説明テキスト',
          imageUrl: 'https://example.com/image.jpg',
          stock: 50,
        };
        const created: Product = {
          id: '550e8400-e29b-41d4-a716-446655440099',
          ...fullInput,
          status: 'draft',
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        vi.mocked(writeRepository.create).mockResolvedValue(created);
        const result = await createProduct(fullInput, context);
        expect(result.name).toBe('フル入力商品');
        expect(result.price).toBe(5000);
        expect(result.description).toBe('詳細説明テキスト');
        expect(result.imageUrl).toBe('https://example.com/image.jpg');
        expect(result.stock).toBe(50);
      });
    });
  });

  describe('Given: buyer権限のユーザーがログインしている', () => {
    it('Then: アクセスが拒否される', async () => {
      const buyerContext = { ...context, session: createMockSession('buyer') };
      await expect(createProduct({ name: 'テスト', price: 100 }, buyerContext)).rejects.toThrow(ForbiddenError);
    });
  });
});
