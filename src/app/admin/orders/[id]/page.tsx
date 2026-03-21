'use client';
/** AdminOrderDetailPage - 管理者注文詳細ページ（ステータス更新付き） */
import { useEffect, useState, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useFetch } from '@/components/hooks/useFetch';
import { useFormSubmit } from '@/components/hooks/useFormSubmit';
import { DataView } from '@/components/data-display/DataView';
import { BackButton } from '@/components/navigation/BackButton';
import { AlertBanner } from '@/components/feedback/AlertBanner';
import { StatusBadge } from '@/components/data-display/StatusBadge';
import { orderStatusLabels, orderStatusColors } from '@/components/data-display/order-status';
import { formatPrice, formatDateTime } from '@/components/utils/format';
import { Button } from '@/components/form';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import type { Order, OrderStatus } from '@/contracts/orders';
import { ValidStatusTransitions } from '@/contracts/orders';

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: rawOrder, isLoading, error, refetch } = useFetch<Order>(
    `/api/orders/${params.id}`,
    undefined,
    { loginUrl: '/admin/login' },
  );
  const order = useMemo(() => rawOrder ? { ...rawOrder, createdAt: new Date(rawOrder.createdAt), updatedAt: new Date(rawOrder.updatedAt) } : null, [rawOrder]);
  const { isSubmitting, error: submitError, submit } = useFormSubmit();
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (order) { setSelectedStatus(order.status); }
  }, [order]);

  const availableTransitions = order ? ValidStatusTransitions[order.status] : [];

  const handleUpdateStatus = () => {
    if (!order || selectedStatus === order.status) return;
    setShowConfirm(true);
  };

  const confirmUpdate = () => {
    setShowConfirm(false);
    setSuccessMessage('');
    submit(async () => {
      const res = await fetch(`/api/orders/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: selectedStatus }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        refetch();
        setSuccessMessage('ステータスを更新しました');
      } else {
        throw new Error(data.error?.message || 'ステータスの更新に失敗しました');
      }
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <BackButton label="注文一覧に戻る" onClick={() => router.push('/admin/orders')} />
      <h1 className="mb-8 text-2xl font-bold text-base-900">注文詳細</h1>
      <DataView
        data={order}
        isLoading={isLoading}
        error={error ?? submitError ?? undefined}
        loadingMessage="注文情報を読み込み中..."
        emptyMessage="注文が見つかりません"
      >
        {(o) => (
          <>
            <AlertBanner variant="success" message={successMessage} />
            <AlertBanner variant="error" message={submitError} />
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-lg border border-base-900/10 bg-white p-6">
                <h2 className="mb-4 text-lg font-semibold text-base-900">注文情報</h2>
                <dl className="space-y-3 text-sm">
                  <div><dt className="text-base-900/60">注文ID</dt><dd className="mt-1 font-medium">{o.id}</dd></div>
                  <div><dt className="text-base-900/60">注文日時</dt><dd className="mt-1">{formatDateTime(o.createdAt)}</dd></div>
                  <div><dt className="text-base-900/60">ステータス</dt><dd className="mt-1"><StatusBadge status={o.status} statusColors={orderStatusColors} statusLabels={orderStatusLabels} /></dd></div>
                </dl>
              </div>
              <div className="rounded-lg border border-base-900/10 bg-white p-6">
                <h2 className="mb-4 text-lg font-semibold text-base-900">顧客情報</h2>
                <dl className="space-y-3 text-sm">
                  <div><dt className="text-base-900/60">ユーザーID</dt><dd className="mt-1 font-medium">{o.userId}</dd></div>
                </dl>
              </div>
            </div>
            <div className="mt-6 rounded-lg border border-base-900/10 bg-white p-6">
              <h2 className="mb-4 text-lg font-semibold text-base-900">注文商品</h2>
              <div className="space-y-4">
                {o.items.map((item) => (
                  <div key={item.productId} className="flex items-center justify-between border-b border-base-900/10 pb-4 last:border-0">
                    <div>
                      <p className="font-medium text-base-900">{item.productName}</p>
                      <p className="text-sm text-base-900/60">{formatPrice(item.price)} × {item.quantity}</p>
                    </div>
                    <p className="font-bold text-base-900">{formatPrice(item.price * item.quantity)}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-2 border-t border-base-900/10 pt-4">
                <div className="flex justify-between text-base-900">
                  <span>小計</span>
                  <span>{formatPrice(o.subtotal)}</span>
                </div>
                <div className="flex justify-between text-base-900">
                  <span>消費税（10%）</span>
                  <span>{formatPrice(o.tax)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-base-900">
                  <span>合計</span>
                  <span>{formatPrice(o.total)}</span>
                </div>
              </div>
            </div>
            {availableTransitions.length > 0 && (
              <div className="mt-6 rounded-lg border border-base-900/10 bg-white p-6">
                <h2 className="mb-4 text-lg font-semibold text-base-900">ステータス更新</h2>
                <div className="flex items-center gap-4">
                  <StatusBadge status={o.status} statusColors={orderStatusColors} statusLabels={orderStatusLabels} />
                  <span className="text-base-900/40">→</span>
                  <select
                    data-testid="status-select"
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="rounded-md border border-base-900/20 px-4 py-2 text-sm"
                  >
                    <option value={o.status} disabled>{orderStatusLabels[o.status]}</option>
                    {availableTransitions.map((s) => (
                      <option key={s} value={s}>{orderStatusLabels[s as OrderStatus]}</option>
                    ))}
                  </select>
                  <Button onClick={handleUpdateStatus} disabled={isSubmitting || selectedStatus === o.status}>
                    {isSubmitting ? '更新中...' : 'ステータス更新'}
                  </Button>
                </div>
              </div>
            )}
            <ConfirmDialog
              open={showConfirm}
              title="ステータス更新の確認"
              message={`ステータスを「${orderStatusLabels[o.status]}」から「${orderStatusLabels[selectedStatus as OrderStatus] || selectedStatus}」に変更しますか？`}
              confirmLabel="更新する"
              cancelLabel="キャンセル"
              onConfirm={confirmUpdate}
              onCancel={() => setShowConfirm(false)}
            />
          </>
        )}
      </DataView>
    </div>
  );
}
