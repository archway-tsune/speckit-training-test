'use client';
/** CatalogView - ページネーション・検索操作（Client Component） */
import { useRouter } from 'next/navigation';
import { ProductList } from '@/domains/catalog/ui';
import type { Product, GetProductsOutput } from '@/contracts/catalog';

interface CatalogViewProps {
  products: Product[];
  pagination: GetProductsOutput['pagination'];
  keyword?: string;
}

export function CatalogView({ products, pagination, keyword }: CatalogViewProps) {
  const router = useRouter();

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    if (keyword) params.set('keyword', keyword);
    router.push(`?${params.toString()}`);
  };

  const handleSearch = (newKeyword: string) => {
    const params = new URLSearchParams();
    if (newKeyword) params.set('keyword', newKeyword);
    router.push(`?${params.toString()}`);
  };

  return (
    <ProductList
      products={products}
      pagination={pagination}
      onPageChange={handlePageChange}
      onSearch={handleSearch}
      searchKeyword={keyword}
    />
  );
}
