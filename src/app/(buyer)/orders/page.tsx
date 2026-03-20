import { OrderList } from '@/domains/orders/ui';

/** useFetch+DataView パターン。注文一覧を取得し表示する。OrderList ドメインコンポーネントに委譲。 */
export default function OrdersPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <OrderList />
    </div>
  );
}
