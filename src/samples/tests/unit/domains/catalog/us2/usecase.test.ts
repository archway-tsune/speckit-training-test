/** ユースケース関数の単体テスト（CRUD 更新系）、AuthorizationError・ValidationError・NotFoundError の例外検証、ロール別認可テストパターン */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthorizationError } from '@/foundation/auth/authorize';
import { ValidationError } from '@/foundation/validation/runtime';
import { getProducts, createProduct, updateProduct, deleteProduct, type ProductRepository } from '@/samples/domains/catalog/api';
import { createMockSession, createMockProduct, createMockProductRepository } from '@/samples/tests/helpers';

describe('getProducts', () => {
  let repository: ProductRepository;
  beforeEach(() => { repository = createMockProductRepository(); });

  describe('Given: 管理者ユーザー', () => {
    describe('When: draft商品を含めて取得する', () => {
      it('Then: 指定したステータスでフィルタリングする', async () => {
        vi.mocked(repository.findAll).mockResolvedValue([]);
        vi.mocked(repository.count).mockResolvedValue(0);
        await getProducts({ page: 1, limit: 20, status: 'draft' }, { session: createMockSession('admin'), repository });
        expect(repository.findAll).toHaveBeenCalledWith(expect.objectContaining({ status: 'draft' }));
      });
    });
  });
});

describe('createProduct', () => {
  let repository: ProductRepository;
  beforeEach(() => { repository = createMockProductRepository(); });

  describe('Given: 管理者ユーザー', () => {
    describe('When: 有効な商品データで登録する', () => {
      it('Then: 商品を作成して返す', async () => {
        const newProduct = createMockProduct();
        vi.mocked(repository.create).mockResolvedValue(newProduct);
        const result = await createProduct({ name: 'テスト商品', price: 1000 }, { session: createMockSession('admin'), repository });
        expect(result.name).toBe('テスト商品');
        expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ name: 'テスト商品', price: 1000 }));
      });
    });

    describe('When: 不正な価格で登録する', () => {
      it('Then: ValidationErrorをスローする', async () => {
        await expect(
          createProduct({ name: 'テスト', price: -100 }, { session: createMockSession('admin'), repository })
        ).rejects.toThrow(ValidationError);
      });
    });
  });

  describe('Given: 購入者ユーザー', () => {
    describe('When: 商品を登録しようとする', () => {
      it('Then: AuthorizationErrorをスローする', async () => {
        await expect(
          createProduct({ name: 'テスト', price: 1000 }, { session: createMockSession('buyer'), repository })
        ).rejects.toThrow(AuthorizationError);
      });
    });
  });
});

describe('updateProduct', () => {
  let repository: ProductRepository;
  beforeEach(() => { repository = createMockProductRepository(); });

  describe('Given: 管理者ユーザーと存在する商品', () => {
    describe('When: 商品情報を更新する', () => {
      it('Then: 更新された商品を返す', async () => {
        const existing = createMockProduct();
        const updated = { ...existing, name: '更新後商品' };
        vi.mocked(repository.findById).mockResolvedValue(existing);
        vi.mocked(repository.update).mockResolvedValue(updated);
        const result = await updateProduct({ id: existing.id, name: '更新後商品' }, { session: createMockSession('admin'), repository });
        expect(result.name).toBe('更新後商品');
      });
    });
  });

  describe('Given: 存在しない商品', () => {
    describe('When: 更新しようとする', () => {
      it('Then: NotFoundErrorをスローする', async () => {
        vi.mocked(repository.findById).mockResolvedValue(null);
        await expect(
          updateProduct({ id: '550e8400-e29b-41d4-a716-446655440999', name: '更新' }, { session: createMockSession('admin'), repository })
        ).rejects.toThrow('商品が見つかりません');
      });
    });
  });

  describe('Given: 購入者ユーザー', () => {
    describe('When: 商品を更新しようとする', () => {
      it('Then: AuthorizationErrorをスローする', async () => {
        await expect(
          updateProduct({ id: '550e8400-e29b-41d4-a716-446655440000', name: '更新' }, { session: createMockSession('buyer'), repository })
        ).rejects.toThrow(AuthorizationError);
      });
    });
  });
});

describe('deleteProduct', () => {
  let repository: ProductRepository;
  beforeEach(() => { repository = createMockProductRepository(); });

  describe('Given: 管理者ユーザーと存在する商品', () => {
    describe('When: 商品を削除する', () => {
      it('Then: 成功レスポンスを返す', async () => {
        vi.mocked(repository.findById).mockResolvedValue(createMockProduct());
        vi.mocked(repository.delete).mockResolvedValue();
        const result = await deleteProduct({ id: '550e8400-e29b-41d4-a716-446655440000' }, { session: createMockSession('admin'), repository });
        expect(result.success).toBe(true);
        expect(repository.delete).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440000');
      });
    });
  });

  describe('Given: 存在しない商品', () => {
    describe('When: 削除しようとする', () => {
      it('Then: NotFoundErrorをスローする', async () => {
        vi.mocked(repository.findById).mockResolvedValue(null);
        await expect(
          deleteProduct({ id: '550e8400-e29b-41d4-a716-446655440999' }, { session: createMockSession('admin'), repository })
        ).rejects.toThrow('商品が見つかりません');
      });
    });
  });

  describe('Given: 購入者ユーザー', () => {
    describe('When: 商品を削除しようとする', () => {
      it('Then: AuthorizationErrorをスローする', async () => {
        await expect(
          deleteProduct({ id: '550e8400-e29b-41d4-a716-446655440000' }, { session: createMockSession('buyer'), repository })
        ).rejects.toThrow(AuthorizationError);
      });
    });
  });
});
