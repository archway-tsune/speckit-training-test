import { CartView } from '@/domains/cart/ui';

/** useFetch+DataView+useFormSubmit パターン。カート内容を取得し、数量変更・削除操作を提供する。CartView ドメインコンポーネントに委譲。 */
export default function CartPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <CartView />
    </div>
  );
}
