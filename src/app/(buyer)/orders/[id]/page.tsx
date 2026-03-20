import { OrderDetail } from '@/domains/orders/ui';

/** useFetch+DataView パターン。注文詳細を取得し表示する。OrderDetail ドメインコンポーネントに委譲。 */
export default function OrderDetailPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <OrderDetail />
    </div>
  );
}
