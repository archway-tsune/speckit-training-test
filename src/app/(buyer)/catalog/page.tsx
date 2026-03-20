import { ProductList } from '@/domains/catalog/ui';

/** useFetch+DataView パターン。商品一覧を取得し DataView で表示する。ProductList ドメインコンポーネントに委譲。 */
export default function CatalogPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <ProductList />
    </div>
  );
}
