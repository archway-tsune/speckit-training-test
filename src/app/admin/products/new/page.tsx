'use client';
/** NewProductPage - 商品登録ページ */
import { useRouter } from 'next/navigation';
import { useFormSubmit } from '@/components/hooks/useFormSubmit';
import { AdminProductForm } from '@/domains/product/ui';

export default function NewProductPage() {
  const router = useRouter();
  const { isSubmitting, error, submit } = useFormSubmit();

  const handleSubmit = (data: { name: string; price: number; description?: string; imageUrl?: string; stock?: number }) => {
    submit(async () => {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (result.success) {
        router.push('/admin/products');
      } else {
        throw new Error(result.error?.message || '商品の登録に失敗しました');
      }
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <AdminProductForm
        onSubmit={handleSubmit}
        onCancel={() => router.push('/admin/products')}
        isSubmitting={isSubmitting}
        error={error}
      />
    </div>
  );
}
