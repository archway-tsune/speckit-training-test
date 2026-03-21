/** CatalogPage - 商品一覧ページ（Server Component）
 *  サーバーサイドで商品データを取得し、ProductList に委譲する。
 *  searchParams の page/keyword でページネーション・検索に対応。
 */
import { getProducts } from '@/domains/catalog/api';
import { productReadRepository } from '@/infrastructure/repositories/product';
import { getServerSession, createGuestSession } from '@/infrastructure/auth/session';
import { CatalogView } from './CatalogView';

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: { page?: string; keyword?: string };
}) {
  const page = Math.max(1, Number(searchParams.page ?? '1'));
  const keyword = searchParams.keyword || undefined;
  const session = await getServerSession();
  const context = {
    session: session ?? createGuestSession(),
    repository: productReadRepository,
  };

  const data = await getProducts({ page, limit: 12, keyword }, context);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <CatalogView
        products={data.products}
        pagination={data.pagination}
        keyword={keyword}
      />
    </div>
  );
}
