// @see barrel: Layout, Header, Footer, NavLink, ToastProvider, useToast, ConfirmDialog, Loading, Error, Empty, AlertBanner, ProductCard, ImagePlaceholder, QuantitySelector, Button, FormField, TextInput, TextArea, Select, SearchBar, ButtonProps, Pagination, BackButton, PaginationData, StatusBadge, orderStatusLabels, orderStatusColors, DataView, DataViewProps, Forbidden, LoginPage, LogoutPage, isAdmin, isBuyer, allowAny, AdminLayout, BuyerLayout, useFetch, useFormSubmit, formatPrice, formatDateTime, formatDate, deserializeDates, emitCartUpdated (@/components)
'use client';
/**
 * Catalog ドメイン - UI 実装
 */
import React from 'react';
import type { Product, GetProductsOutput } from '@/contracts/catalog';
import { ProductCard } from '@/components/product/ProductCard';
import { Pagination } from '@/components/navigation/Pagination';
import { StatusBadge } from '@/components/data-display/StatusBadge';
import { SearchBar } from '@/components/form/SearchBar';
import { Empty } from '@/components/feedback/Empty';
import { ImagePlaceholder } from '@/components/product/ImagePlaceholder';
import { BackButton } from '@/components/navigation/BackButton';
import { Button } from '@/components/form';
import { formatPrice } from '@/components/utils/format';

const stockStatusColors: Record<string, string> = {
  'out-of-stock': 'bg-red-100 text-red-800',
};

const stockStatusLabels: Record<string, string> = {
  'out-of-stock': '在庫切れ',
};

export interface ProductListProps {
  products?: Product[];
  pagination?: GetProductsOutput['pagination'];
  onPageChange?: (page: number) => void;
  onSearch?: (keyword: string) => void;
  searchKeyword?: string;
}

export function ProductList({ products, pagination, onPageChange, onSearch, searchKeyword }: ProductListProps) {
  if (!products || products.length === 0) {
    return (
      <div>
        {onSearch && (
          <div className="mb-6">
            <SearchBar onSearch={onSearch} defaultValue={searchKeyword} placeholder="商品を検索..." />
          </div>
        )}
        <Empty message="商品がありません" />
      </div>
    );
  }

  return (
    <div>
      {onSearch && (
        <div className="mb-6">
          <SearchBar onSearch={onSearch} defaultValue={searchKeyword} placeholder="商品を検索..." />
        </div>
      )}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((product) => (
          <div key={product.id} className="relative">
            {product.stock === 0 && (
              <StatusBadge
                status="out-of-stock"
                statusColors={stockStatusColors}
                statusLabels={stockStatusLabels}
                variant="overlay"
              />
            )}
            <ProductCard
              id={product.id}
              name={product.name}
              price={product.price}
              imageUrl={product.imageUrl ?? undefined}
              linkHref={`/catalog/${product.id}`}
            />
          </div>
        ))}
      </div>
      {pagination && pagination.totalPages > 1 && (
        <Pagination
          page={pagination.page}
          limit={pagination.limit}
          total={pagination.total}
          totalPages={pagination.totalPages}
          onPageChange={onPageChange ?? (() => {})}
        />
      )}
    </div>
  );
}

export interface ProductDetailProps {
  product?: Product;
  onAddToCart?: (productId: string) => void;
  onBack?: () => void;
  isAddingToCart?: boolean;
}

export function ProductDetail({ product, onAddToCart, onBack, isAddingToCart }: ProductDetailProps) {
  if (!product) {
    return <Empty message="商品が見つかりません" />;
  }

  return (
    <div className="mx-auto max-w-4xl">
      {onBack && <BackButton label="戻る" onClick={onBack} />}
      <div className="grid gap-8 md:grid-cols-2">
        <div className="aspect-square w-full overflow-hidden rounded-lg">
          <ImagePlaceholder
            src={product.imageUrl ?? undefined}
            alt={product.name}
            className="h-full w-full rounded-none object-cover"
          />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-base-900">{product.name}</h1>
          <p className="mt-4 text-3xl font-bold text-base-900">{formatPrice(product.price)}</p>
          {product.description && (
            <div className="mt-6">
              <h2 className="text-sm font-medium text-base-900/60">商品説明</h2>
              <p className="mt-2 text-base-900/80">{product.description}</p>
            </div>
          )}
          <p className="mt-4 text-sm text-base-900/60">
            在庫数: {product.stock}
          </p>
          {onAddToCart && (
            <Button
              className="mt-8 w-full py-3 text-base"
              onClick={() => onAddToCart(product.id)}
              disabled={product.stock === 0 || isAddingToCart}
            >
              カートに追加
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
