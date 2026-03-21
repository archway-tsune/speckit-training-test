'use client';
/** OrderCompletePage - 注文完了ページ（チェックアウトフロー専用） */
import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/form';

export default function OrderCompletePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams.get('orderId');

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-lg border border-base-900/10 bg-white p-8 text-center">
        <h1 className="mb-4 text-3xl font-bold text-base-900">ご注文ありがとうございます</h1>
        <p className="mb-2 text-lg text-base-900/80">ご注文が確定しました。</p>
        {orderId && (
          <p className="mb-6 text-base-900/60" data-testid="order-id">
            注文ID: {orderId}
          </p>
        )}
        <div className="flex justify-center gap-4">
          <Button variant="primary" onClick={() => router.push('/orders')}>
            注文履歴を見る
          </Button>
          <Button variant="secondary" onClick={() => router.push('/catalog')}>
            商品一覧に戻る
          </Button>
        </div>
      </div>
    </div>
  );
}
