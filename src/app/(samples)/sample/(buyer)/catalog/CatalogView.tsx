'use client';
/** CatalogView - カートUI・ページネーション操作（Client Component） */
import { useRouter } from 'next/navigation';
import { ProductList } from '@/samples/domains/catalog/ui/ProductList';
import { useToast } from '@/components/feedback/Toast';
import { emitCartUpdated } from '@/components/utils/events';
import type { Product } from '@/samples/contracts/catalog';
import type { PaginationData } from '@/components/navigation/Pagination';

interface CatalogViewProps {
  products: Product[];
  pagination: PaginationData;
  role: 'buyer' | 'admin' | null;
}

export function CatalogView({ products, pagination, role }: CatalogViewProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const handleAddToCart = async (productId: string) => {
    try {
      const res = await fetch('/sample/api/cart/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      if (res.ok) {
        emitCartUpdated();
        showToast('カートに追加しました', 'success');
      } else if (res.status === 401) {
        router.push('/sample/login');
      } else {
        const body = await res.json();
        showToast(body.error?.message || 'カートへの追加に失敗しました', 'error');
      }
    } catch {
      showToast('カートへの追加に失敗しました', 'error');
    }
  };

  if (products.length === 0) {
    return <p className="text-base-900/70">商品がありません</p>;
  }

  return (
    <ProductList
      products={products}
      pagination={pagination}
      basePath="/sample"
      onPageChange={(page) => router.push(`?page=${page}`)}
      onAddToCart={role !== 'admin' ? handleAddToCart : undefined}
    />
  );
}
