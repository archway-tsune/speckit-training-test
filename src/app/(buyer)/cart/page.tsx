'use client';

import { useRouter } from 'next/navigation';
import { useFetch, DataView, Button } from '@/components';
import { CartView } from '@/domains/cart/ui';
import type { Cart } from '@/contracts/cart';
import { emitCartUpdated } from '@/components';

/** useFetch+DataView パターン。カート内容を取得し、数量変更・削除操作を提供する。CartView ドメインコンポーネントに委譲。 */
export default function CartPage() {
  const router = useRouter();
  const { data: cart, error, isLoading, refetch } = useFetch<Cart>('/api/cart');

  const handleUpdateQuantity = async (productId: string, quantity: number) => {
    const res = await fetch(`/api/cart/items/${productId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity }),
    });
    if (res.ok) {
      refetch();
      emitCartUpdated();
    }
  };

  const handleRemove = async (productId: string) => {
    const res = await fetch(`/api/cart/items/${productId}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      refetch();
      emitCartUpdated();
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <DataView
        data={cart}
        error={error}
        isLoading={isLoading}
        loadingMessage="カートを読み込み中..."
        emptyMessage="カートに商品がありません"
        emptyCheck={(c) => !c || c.items?.length === 0}
        emptyActionLabel="商品一覧を見る"
        emptyOnAction={() => router.push('/catalog')}
      >
        {(cartData) => (
          <>
            <CartView
              cart={cartData}
              onUpdateQuantity={handleUpdateQuantity}
              onRemove={handleRemove}
            />
            {cartData.items.length > 0 && (
              <div className="mx-auto max-w-4xl mt-4 text-right">
                <Button variant="primary" onClick={() => router.push('/checkout')}>
                  注文手続きへ
                </Button>
              </div>
            )}
          </>
        )}
      </DataView>
    </div>
  );
}
