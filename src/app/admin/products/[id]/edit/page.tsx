'use client';
/** EditProductPage - 商品編集ページ */
import { useRouter, useParams } from 'next/navigation';
import type { Product } from '@/contracts/catalog';
import { useFetch } from '@/components/hooks/useFetch';
import { useFormSubmit } from '@/components/hooks/useFormSubmit';
import { DataView } from '@/components/data-display/DataView';
import { AdminProductForm } from '@/domains/product/ui';

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: product, isLoading, error: fetchError, refetch } = useFetch<Product>(`/api/admin/products/${params.id}`);
  const { isSubmitting, error: submitError, submit } = useFormSubmit();

  const handleSubmit = (data: { name: string; price: number; description?: string; imageUrl?: string; stock?: number }) => {
    submit(async () => {
      const res = await fetch(`/api/admin/products/${params.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (result.success) {
        router.push('/admin/products');
      } else {
        throw new Error(result.error?.message || '商品の更新に失敗しました');
      }
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <DataView
        data={product}
        isLoading={isLoading}
        error={fetchError ?? undefined}
        onRetry={() => refetch()}
        loadingMessage="商品を読み込み中..."
      >
        {(p) => (
          <AdminProductForm
            product={p}
            onSubmit={handleSubmit}
            onCancel={() => router.push('/admin/products')}
            isSubmitting={isSubmitting}
            error={submitError}
          />
        )}
      </DataView>
    </div>
  );
}
