'use client';
/** CheckoutPage - 注文確認ページ */
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { formatPrice } from '@/components/utils/format';
import { useFetch } from '@/components/hooks/useFetch';
import { useFormSubmit } from '@/components/hooks/useFormSubmit';
import { DataView } from '@/components/data-display/DataView';
import { AlertBanner } from '@/components/feedback/AlertBanner';
import { Button } from '@/components/form';
import { emitCartUpdated } from '@/components/utils/events';
import type { Cart } from '@/contracts/cart';

export default function CheckoutPage() {
  const router = useRouter();
  const { isSubmitting, error: submitError, submit } = useFormSubmit();

  const { data: cart, isLoading, error, refetch } = useFetch<Cart>(
    '/api/cart',
    undefined,
    { loginUrl: '/login' },
  );

  useEffect(() => {
    if (cart && cart.items.length === 0) {
      router.push('/cart');
    }
  }, [cart, router]);

  const handleSubmitOrder = () => submit(async () => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmed: true }),
    });
    const data = await res.json();
    if (data.success && data.data) {
      emitCartUpdated();
      router.push(`/checkout/complete?orderId=${data.data.id}`);
    } else {
      throw new Error(data.error?.message || '注文の作成に失敗しました');
    }
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-8 text-3xl font-bold text-base-900">注文確認</h1>
      <DataView
        data={cart}
        isLoading={isLoading}
        error={error ?? submitError ?? undefined}
        onRetry={() => refetch()}
        loadingMessage="カートを読み込み中..."
        emptyCheck={(d) => d.items.length === 0}
        emptyMessage="カートは空です"
        emptyActionLabel="カートに戻る"
        emptyOnAction={() => router.push('/cart')}
      >
        {(c) => {
          const subtotal = c.subtotal;
          const tax = Math.floor(subtotal * 0.1);
          const total = subtotal + tax;
          return (
            <>
              <AlertBanner variant="error" message={submitError} />
              <div className="rounded-lg border border-base-900/10 bg-white p-6">
                <h2 className="mb-4 text-lg font-semibold text-base-900">注文商品</h2>
                <div className="space-y-4">
                  {c.items.map((item) => (
                    <div key={item.productId} className="flex items-center justify-between border-b border-base-900/10 pb-4 last:border-0">
                      <div>
                        <p className="font-medium text-base-900">{item.productName}</p>
                        <p className="text-sm text-base-900/60">{formatPrice(item.price)} × {item.quantity}</p>
                      </div>
                      <p className="font-bold text-base-900">{formatPrice(item.price * item.quantity)}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-6 space-y-2 border-t border-base-900/10 pt-6">
                  <div className="flex justify-between text-base-900">
                    <span>小計</span>
                    <span data-testid="checkout-subtotal">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-base-900">
                    <span>消費税（10%）</span>
                    <span data-testid="checkout-tax">{formatPrice(tax)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-base-900">
                    <span>合計</span>
                    <span data-testid="checkout-total">{formatPrice(total)}</span>
                  </div>
                </div>
                <div className="mt-6 text-right">
                  <Button onClick={handleSubmitOrder} disabled={isSubmitting}>
                    {isSubmitting ? '注文処理中...' : '注文を確定'}
                  </Button>
                </div>
              </div>
            </>
          );
        }}
      </DataView>
    </div>
  );
}
