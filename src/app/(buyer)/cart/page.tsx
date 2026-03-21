'use client';

import { useRouter } from 'next/navigation';
import { useFetch, DataView, useFormSubmit } from '@/components';
import { CartView } from '@/domains/cart/ui';
import { emitCartUpdated } from '@/components';

/** useFetch+DataView+useFormSubmit パターン。カート内容を取得し、数量変更・削除操作を提供する。CartView ドメインコンポーネントに委譲。 */
export default function CartPage() {
  const router = useRouter();
  const { data: cart, error, isLoading, refetch } = useFetch('/api/cart');
  const { submit } = useFormSubmit();

  const handleUpdateQuantity = async (productId: string, quantity: number) => {
    await submit(`/api/cart/items/${productId}`, {
      method: 'PUT',
      body: { quantity },
    });
    refetch();
    emitCartUpdated();
  };

  const handleRemove = async (productId: string) => {
    await submit(`/api/cart/items/${productId}`, {
      method: 'DELETE',
    });
    refetch();
    emitCartUpdated();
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
          <CartView
            cart={cartData}
            onUpdateQuantity={handleUpdateQuantity}
            onRemove={handleRemove}
          />
        )}
      </DataView>
    </div>
  );
}
