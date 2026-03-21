'use client';
/** AdminProductsPage - 管理者向け商品一覧ページ */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Product } from '@/contracts/catalog';
import type { GetAdminProductsOutput } from '@/contracts/product';
import { useFetch } from '@/components/hooks/useFetch';
import { DataView } from '@/components/data-display/DataView';
import { ConfirmDialog } from '@/components';
import { AdminProductList } from '@/domains/product/ui';

export default function AdminProductsPage() {
  const router = useRouter();
  const [page, setPage] = useState('1');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const { data, isLoading, error, refetch } = useFetch<GetAdminProductsOutput>('/api/admin/products', { limit: '20', page });

  const handleStatusChange = async (productId: string, status: Product['status']) => {
    await fetch(`/api/admin/products/${productId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    refetch();
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    await fetch(`/api/admin/products/${deleteTarget}`, { method: 'DELETE' });
    setDeleteTarget(null);
    refetch();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <DataView
        data={data}
        isLoading={isLoading}
        error={error ?? undefined}
        loadingMessage="商品を読み込み中..."
        emptyMessage="商品が登録されていません"
        emptyCheck={(d) => d.products.length === 0}
      >
        {(d) => (
          <AdminProductList
            products={d.products}
            pagination={d.pagination}
            onStatusChange={handleStatusChange}
            onDelete={(id) => setDeleteTarget(id)}
            onEdit={(id) => router.push(`/admin/products/${id}/edit`)}
            onPageChange={(p) => setPage(String(p))}
            onNewProduct={() => router.push('/admin/products/new')}
          />
        )}
      </DataView>
      <ConfirmDialog
        open={deleteTarget !== null}
        message="この商品を削除しますか？"
        confirmLabel="削除する"
        variant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
