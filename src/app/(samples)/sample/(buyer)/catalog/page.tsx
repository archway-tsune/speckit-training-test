/** CatalogPage - 商品一覧ページ（Server Component）
 *  router.push によるページネーションで Next.js RSC フェッチが発生し、
 *  E2E テストの waitForLoadState('networkidle') が確実に待機できる。
 */
import { getProducts } from '@/samples/domains/catalog/api';
import { productRepository } from '@/samples/infrastructure/repositories/product';
import { getServerSession } from '@/samples/infrastructure/auth/session';
import { CatalogView } from './CatalogView';

/** サンプル用ページサイズ（15件を2ページに分割してページネーションをデモ） */
const SAMPLE_PAGE_LIMIT = 12;

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: { page?: string };
}) {
  const page = Math.max(1, Number(searchParams.page ?? '1'));
  const session = await getServerSession();
  const context = {
    session: session ?? { role: 'buyer' as const, userId: 'guest', expiresAt: new Date(0) },
    repository: productRepository,
  };

  const data = await getProducts({ page, limit: SAMPLE_PAGE_LIMIT }, context);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-8 text-3xl font-bold text-base-900">商品一覧</h1>
      <CatalogView products={data.products} pagination={data.pagination} role={session?.role ?? null} />
    </div>
  );
}
