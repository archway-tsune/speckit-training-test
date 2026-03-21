// @see barrel: Layout, Header, Footer, NavLink, ToastProvider, useToast, ConfirmDialog, Loading, Error, Empty, AlertBanner, ProductCard, ImagePlaceholder, QuantitySelector, Button, FormField, TextInput, TextArea, Select, SearchBar, ButtonProps, Pagination, BackButton, PaginationData, StatusBadge, orderStatusLabels, orderStatusColors, DataView, DataViewProps, Forbidden, LoginPage, LogoutPage, isAdmin, isBuyer, allowAny, AdminLayout, BuyerLayout, useFetch, useFormSubmit, formatPrice, formatDateTime, formatDate, deserializeDates, emitCartUpdated (@/components)
/**
 * Cart ドメイン - ユースケース実装
 * authorize → validate → ビジネスロジック
 */
import type { SessionData } from '@/foundation/auth/session';
import { authorize } from '@/foundation/auth/authorize';
import { validate } from '@/foundation/validation/runtime';
import {
  AddToCartInputSchema,
  GetCartInputSchema,
  UpdateCartItemInputSchema,
  RemoveFromCartInputSchema,
} from '@/contracts/cart';
import type {
  CartRepository,
  ProductFetcher,
  GetCartOutput,
  AddToCartOutput,
  UpdateCartItemOutput,
  RemoveFromCartOutput,
} from '@/contracts/cart';
import { AppError, ErrorCode } from '@/foundation/errors/handler';
import { NotImplementedError, NotFoundError } from '@/foundation/errors/domain-errors';

// re-export for consumers
export { NotImplementedError, NotFoundError };

/**
 * Cart ドメインコンテキスト
 */
export interface CartContext {
  session: SessionData;
  repository: CartRepository;
  productFetcher: ProductFetcher;
}

/**
 * カートアイテム未存在エラー
 */
export class CartItemNotFoundError extends AppError {
  constructor(message = 'カートアイテムが見つかりません') {
    super(ErrorCode.NOT_FOUND, message);
    this.name = 'CartItemNotFoundError';
  }
}

/**
 * 在庫不足エラー
 */
export class InsufficientStockError extends AppError {
  constructor(message = '在庫が不足しています') {
    super(ErrorCode.CONFLICT, message);
    this.name = 'InsufficientStockError';
  }
}

export async function getCart(_rawInput: unknown, context: CartContext): Promise<GetCartOutput> {
  authorize(context.session, 'buyer');
  validate(GetCartInputSchema, _rawInput);
  let cart = await context.repository.findByUserId(context.session.userId);
  if (!cart) {
    cart = await context.repository.create(context.session.userId);
  }
  return cart;
}

export async function addToCart(rawInput: unknown, context: CartContext): Promise<AddToCartOutput> {
  authorize(context.session, 'buyer');
  const input = validate(AddToCartInputSchema, rawInput);

  const product = await context.productFetcher.findById(input.productId);
  if (!product) {
    throw new NotFoundError('商品が見つかりません');
  }

  let cart = await context.repository.findByUserId(context.session.userId);
  if (!cart) {
    cart = await context.repository.create(context.session.userId);
  }

  const existingItem = cart.items.find((item) => item.productId === input.productId);
  const currentQuantity = existingItem ? existingItem.quantity : 0;
  const newQuantity = currentQuantity + (input.quantity ?? 1);

  if (newQuantity > product.stock) {
    throw new InsufficientStockError('在庫が不足しています');
  }

  if (existingItem) {
    return context.repository.updateItemQuantity(
      context.session.userId,
      input.productId,
      newQuantity,
    );
  }

  return context.repository.addItem(context.session.userId, {
    productId: product.id,
    productName: product.name,
    price: product.price,
    imageUrl: product.imageUrl,
    stock: product.stock,
    quantity: input.quantity ?? 1,
  });
}

export async function updateCartItem(rawInput: unknown, context: CartContext): Promise<UpdateCartItemOutput> {
  authorize(context.session, 'buyer');
  const input = validate(UpdateCartItemInputSchema, rawInput);

  const cart = await context.repository.findByUserId(context.session.userId);
  if (!cart) {
    throw new NotFoundError('カートが見つかりません');
  }

  const existingItem = cart.items.find((item) => item.productId === input.productId);
  if (!existingItem) {
    throw new CartItemNotFoundError();
  }

  const product = await context.productFetcher.findById(input.productId);
  if (!product) {
    throw new NotFoundError('商品が見つかりません');
  }

  if (input.quantity > product.stock) {
    throw new InsufficientStockError('在庫が不足しています');
  }

  return context.repository.updateItemQuantity(
    context.session.userId,
    input.productId,
    input.quantity,
  );
}

export async function removeFromCart(rawInput: unknown, context: CartContext): Promise<RemoveFromCartOutput> {
  authorize(context.session, 'buyer');
  const input = validate(RemoveFromCartInputSchema, rawInput);

  const cart = await context.repository.findByUserId(context.session.userId);
  if (!cart) {
    throw new NotFoundError('カートが見つかりません');
  }

  const existingItem = cart.items.find((item) => item.productId === input.productId);
  if (!existingItem) {
    throw new CartItemNotFoundError();
  }

  return context.repository.removeItem(context.session.userId, input.productId);
}
