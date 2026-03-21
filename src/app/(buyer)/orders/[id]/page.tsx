'use client';
/** OrderDetailPage - 注文詳細ページ */
import { useParams, useRouter } from 'next/navigation';
import { OrderDetail } from '@/domains/orders/ui';
import { DataView } from '@/components/data-display/DataView';
import { useFetch } from '@/components/hooks/useFetch';
import type { Order } from '@/contracts/orders';

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const { data: order, isLoading, error } = useFetch<Order>(
    `/api/orders/${id}`,
    undefined,
    { loginUrl: '/login' },
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <DataView
        data={order}
        isLoading={isLoading}
        error={error ?? undefined}
        loadingMessage="注文詳細を読み込み中..."
        emptyMessage="注文が見つかりません"
      >
        {(o) => {
          const orderWithDates = { ...o, createdAt: new Date(o.createdAt), updatedAt: new Date(o.updatedAt) };
          return <OrderDetail order={orderWithDates} onBack={() => router.push('/orders')} />;
        }}
      </DataView>
    </div>
  );
}
