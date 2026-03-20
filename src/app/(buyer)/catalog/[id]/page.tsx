import { ProductDetail } from '@/domains/catalog/ui';

/** useFetch+DataView パターン。商品詳細を取得し表示する。ProductDetail ドメインコンポーネントに委譲。 */
export default function ProductDetailPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <ProductDetail />
    </div>
  );
}
