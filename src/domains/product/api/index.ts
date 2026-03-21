// @see barrel: Layout, Header, Footer, NavLink, ToastProvider, useToast, ConfirmDialog, Loading, Error, Empty, AlertBanner, ProductCard, ImagePlaceholder, QuantitySelector, Button, FormField, TextInput, TextArea, Select, SearchBar, ButtonProps, Pagination, BackButton, PaginationData, StatusBadge, orderStatusLabels, orderStatusColors, DataView, DataViewProps, Forbidden, LoginPage, LogoutPage, isAdmin, isBuyer, allowAny, AdminLayout, BuyerLayout, useFetch, useFormSubmit, formatPrice, formatDateTime, formatDate, deserializeDates, emitCartUpdated (@/components)
/**
 * Product ドメイン - ユースケース実装（管理者向け商品管理）
 */
import type { SessionData } from '@/foundation/auth/session';
import type { ProductReadRepository } from '@/contracts/catalog';
import type { ProductWriteRepository } from '@/contracts/product';
import type {
  GetAdminProductsOutput,
  GetAdminProductByIdOutput,
  CreateProductOutput,
  UpdateProductOutput,
  DeleteProductOutput,
} from '@/contracts/product';
import {
  GetAdminProductsInputSchema,
  GetAdminProductByIdInputSchema,
  CreateProductInputSchema,
  UpdateProductInputSchema,
  DeleteProductInputSchema,
} from '@/contracts/product';
import { authorize } from '@/foundation/auth/authorize';
import { validate } from '@/foundation/validation/runtime';
import { NotFoundError } from '@/foundation/errors/domain-errors';

/**
 * Product ドメインコンテキスト
 */
export interface ProductContext {
  session: SessionData;
  readRepository: ProductReadRepository;
  writeRepository: ProductWriteRepository;
}

export async function listProducts(rawInput: unknown, context: ProductContext): Promise<GetAdminProductsOutput> {
  authorize(context.session, 'admin');
  const input = validate(GetAdminProductsInputSchema, rawInput);
  const page = input.page ?? 1;
  const limit = input.limit ?? 20;
  const status = input.status || undefined;
  const offset = (page - 1) * limit;
  const [products, total] = await Promise.all([
    context.readRepository.findAll({ status, offset, limit }),
    context.readRepository.count(status),
  ]);
  return { products, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function getProduct(rawInput: unknown, context: ProductContext): Promise<GetAdminProductByIdOutput> {
  authorize(context.session, 'admin');
  const input = validate(GetAdminProductByIdInputSchema, rawInput);
  const product = await context.readRepository.findById(input.id);
  if (!product) throw new NotFoundError('商品が見つかりません');
  return product;
}

export async function createProduct(rawInput: unknown, context: ProductContext): Promise<CreateProductOutput> {
  authorize(context.session, 'admin');
  const input = validate(CreateProductInputSchema, rawInput);
  return context.writeRepository.create({
    name: input.name,
    price: input.price,
    description: input.description ?? undefined,
    imageUrl: input.imageUrl ?? undefined,
    stock: input.stock ?? 0,
    status: 'draft',
  });
}

export async function updateProduct(rawInput: unknown, context: ProductContext): Promise<UpdateProductOutput> {
  authorize(context.session, 'admin');
  const input = validate(UpdateProductInputSchema, rawInput);
  const existing = await context.readRepository.findById(input.id);
  if (!existing) throw new NotFoundError('商品が見つかりません');
  const updates: Record<string, unknown> = {};
  if (input.name !== undefined) updates.name = input.name;
  if (input.price !== undefined) updates.price = input.price;
  if (input.description !== undefined) updates.description = input.description;
  if (input.imageUrl !== undefined) updates.imageUrl = input.imageUrl;
  if (input.stock !== undefined) updates.stock = input.stock;
  if (input.status !== undefined) updates.status = input.status;
  return context.writeRepository.update(input.id, updates);
}

export async function deleteProduct(rawInput: unknown, context: ProductContext): Promise<DeleteProductOutput> {
  authorize(context.session, 'admin');
  const input = validate(DeleteProductInputSchema, rawInput);
  const existing = await context.readRepository.findById(input.id);
  if (!existing) throw new NotFoundError('商品が見つかりません');
  await context.writeRepository.delete(input.id);
  return { success: true };
}
