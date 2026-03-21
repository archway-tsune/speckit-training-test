// @see barrel: Layout, Header, Footer, NavLink, ToastProvider, useToast, ConfirmDialog, Loading, Error, Empty, AlertBanner, ProductCard, ImagePlaceholder, QuantitySelector, Button, FormField, TextInput, TextArea, Select, SearchBar, ButtonProps, Pagination, BackButton, PaginationData, StatusBadge, orderStatusLabels, orderStatusColors, DataView, DataViewProps, Forbidden, LoginPage, LogoutPage, isAdmin, isBuyer, allowAny, AdminLayout, BuyerLayout, useFetch, useFormSubmit, formatPrice, formatDateTime, formatDate, deserializeDates, emitCartUpdated (@/components)
/**
 * Catalog ドメイン - ユースケース実装
 */
import type { SessionData } from '@/foundation/auth/session';
import { validate } from '@/foundation/validation/runtime';
import {
  GetProductsInputSchema,
  GetProductByIdInputSchema,
  type ProductReadRepository,
  type GetProductsOutput,
  type GetProductByIdOutput,
} from '@/contracts/catalog';
import { NotImplementedError, NotFoundError } from '@/foundation/errors/domain-errors';

// re-export for consumers
export { NotImplementedError, NotFoundError };

/**
 * Catalog ドメインコンテキスト
 */
export interface CatalogContext {
  session: SessionData;
  repository: ProductReadRepository;
}

export async function getProducts(rawInput: unknown, context: CatalogContext): Promise<GetProductsOutput> {
  const input = validate(GetProductsInputSchema, rawInput);
  const page = input.page ?? 1;
  const limit = input.limit ?? 12;
  const status = context.session.role === 'buyer' ? 'published' : (input.status || undefined);
  const keyword = input.keyword || undefined;
  const offset = (page - 1) * limit;
  const [products, total] = await Promise.all([
    context.repository.findAll({ status, offset, limit, keyword }),
    context.repository.count(status, keyword),
  ]);
  return { products, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function getProductById(rawInput: unknown, context: CatalogContext): Promise<GetProductByIdOutput> {
  const input = validate(GetProductByIdInputSchema, rawInput);
  const product = await context.repository.findById(input.id);
  if (!product) throw new NotFoundError('商品が見つかりません');
  if (context.session.role === 'buyer' && product.status !== 'published') {
    throw new NotFoundError('商品が見つかりません');
  }
  return product;
}

