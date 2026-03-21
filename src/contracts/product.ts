/**
 * Product ドメイン契約定義
 * 管理者向け商品CRUD・ステータス管理
 */

import { z } from 'zod';
import { ProductSchema, ProductStatusSchema } from '@/contracts/catalog';
import type { Product } from '@/contracts/catalog';

// ─────────────────────────────────────────────────────────────────
// 管理者向け商品一覧取得 (GET /api/admin/products)
// ─────────────────────────────────────────────────────────────────

/**
 * 管理者向け商品一覧取得 - 入力
 */
export const GetAdminProductsInputSchema = z.object({
  /** ページ番号（1始まり） */
  page: z.coerce.number().int().min(1).default(1),
  /** 1ページあたりの件数（デフォルト20） */
  limit: z.coerce.number().int().min(1).max(100).default(20),
  /** ステータスフィルタ */
  status: ProductStatusSchema.optional(),
});
export type GetAdminProductsInput = z.infer<typeof GetAdminProductsInputSchema>;

/**
 * 管理者向け商品一覧取得 - 出力
 */
export const GetAdminProductsOutputSchema = z.object({
  products: z.array(ProductSchema),
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    totalPages: z.number(),
  }),
});
export type GetAdminProductsOutput = z.infer<typeof GetAdminProductsOutputSchema>;

// ─────────────────────────────────────────────────────────────────
// 管理者向け商品詳細取得 (GET /api/admin/products/:id)
// ─────────────────────────────────────────────────────────────────

/**
 * 管理者向け商品詳細取得 - 入力
 */
export const GetAdminProductByIdInputSchema = z.object({
  id: z.string().uuid(),
});
export type GetAdminProductByIdInput = z.infer<typeof GetAdminProductByIdInputSchema>;

/**
 * 管理者向け商品詳細取得 - 出力
 */
export const GetAdminProductByIdOutputSchema = ProductSchema;
export type GetAdminProductByIdOutput = z.infer<typeof GetAdminProductByIdOutputSchema>;

// ─────────────────────────────────────────────────────────────────
// 商品登録 (POST /api/admin/products)
// ─────────────────────────────────────────────────────────────────

/**
 * 商品登録 - 入力
 */
export const CreateProductInputSchema = z.object({
  name: z.string().min(1, '商品名を入力してください').max(200, '商品名は200文字以内で入力してください'),
  price: z.number().int().min(0, '価格は0以上で入力してください'),
  description: z.string().max(2000, '商品説明は2000文字以内で入力してください').optional(),
  imageUrl: z.string().url('有効なURLを入力してください').optional(),
  stock: z.number().int().min(0, '在庫数は0以上で入力してください').default(0),
});
export type CreateProductInput = z.infer<typeof CreateProductInputSchema>;

/**
 * 商品登録 - 出力
 */
export const CreateProductOutputSchema = ProductSchema;
export type CreateProductOutput = z.infer<typeof CreateProductOutputSchema>;

// ─────────────────────────────────────────────────────────────────
// 商品更新 (PUT /api/admin/products/:id)
// ─────────────────────────────────────────────────────────────────

/**
 * 商品更新 - 入力
 */
export const UpdateProductInputSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, '商品名を入力してください').max(200, '商品名は200文字以内で入力してください').optional(),
  price: z.number().int().min(0, '価格は0以上で入力してください').optional(),
  description: z.string().max(2000, '商品説明は2000文字以内で入力してください').optional(),
  imageUrl: z.string().url('有効なURLを入力してください').optional(),
  stock: z.number().int().min(0, '在庫数は0以上で入力してください').optional(),
  status: ProductStatusSchema.optional(),
});
export type UpdateProductInput = z.infer<typeof UpdateProductInputSchema>;

/**
 * 商品更新 - 出力
 */
export const UpdateProductOutputSchema = ProductSchema;
export type UpdateProductOutput = z.infer<typeof UpdateProductOutputSchema>;

// ─────────────────────────────────────────────────────────────────
// 商品削除 (DELETE /api/admin/products/:id)
// ─────────────────────────────────────────────────────────────────

/**
 * 商品削除 - 入力
 */
export const DeleteProductInputSchema = z.object({
  id: z.string().uuid(),
});
export type DeleteProductInput = z.infer<typeof DeleteProductInputSchema>;

/**
 * 商品削除 - 出力
 */
export const DeleteProductOutputSchema = z.object({
  success: z.literal(true),
});
export type DeleteProductOutput = z.infer<typeof DeleteProductOutputSchema>;

// ─────────────────────────────────────────────────────────────────
// リポジトリインターフェース（書き込み専用）
// ─────────────────────────────────────────────────────────────────

export interface ProductWriteRepository {
  create(
    data: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Product>;
  update(
    id: string,
    data: Partial<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<Product>;
  delete(id: string): Promise<void>;
}
