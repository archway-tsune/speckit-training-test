'use client';
/** ProductDetailPage - 商品詳細ページ (useFetch+DataView パターン) */
import { useState } from 'react';
import { useRouter, useParams, usePathname } from 'next/navigation';
import { ProductDetail } from '@/domains/catalog/ui';
import { DataView } from '@/components/data-display/DataView';
import { useFetch } from '@/components/hooks/useFetch';
import { useToast } from '@/components/feedback/Toast';
import { emitCartUpdated } from '@/components/utils/events';
import type { Product } from '@/contracts/catalog';

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const pathname = usePathname();
  const { showToast } = useToast();
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  const { data: product, isLoading, error } = useFetch<Product>(
    `/api/catalog/products/${params.id}`,
  );

  const handleAddToCart = async (productId: string) => {
    if (isAddingToCart) return;
    setIsAddingToCart(true);
    try {
      const res = await fetch('/api/cart/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      if (res.ok) {
        showToast('カートに追加しました', 'success');
        emitCartUpdated();
      } else if (res.status === 401) {
        router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
        return;
      } else {
        const data = await res.json();
        showToast(data.error?.message || '在庫が不足しています', 'error');
      }
    } catch {
      showToast('カートへの追加に失敗しました', 'error');
    } finally {
      setIsAddingToCart(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <DataView
        data={product}
        isLoading={isLoading}
        error={error ?? undefined}
        loadingMessage="商品情報を読み込み中..."
      >
        {(p) => (
          <ProductDetail
            product={p}
            onAddToCart={handleAddToCart}
            onBack={() => router.push('/catalog')}
            isAddingToCart={isAddingToCart}
          />
        )}
      </DataView>
    </div>
  );
}
