'use client';
/** AdminOrdersPage - 管理者注文一覧ページ */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFetch } from '@/components/hooks/useFetch';
import { DataView } from '@/components/data-display/DataView';
import { Select } from '@/components/form';
import { Pagination } from '@/components/navigation/Pagination';
import { StatusBadge, orderStatusLabels, orderStatusColors } from '@/components/data-display/StatusBadge';
import { formatPrice, formatDate } from '@/components/utils/format';
import { Button } from '@/components/form';
import type { GetOrdersOutput, OrderStatus } from '@/contracts/orders';

export default function AdminOrdersPage() {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('');

  const params: Record<string, string> = { page: String(currentPage) };
  if (statusFilter) params.status = statusFilter;

  const { data, isLoading, error } = useFetch<GetOrdersOutput>(
    '/api/orders',
    params,
    { loginUrl: '/admin/login' },
  );

  const statusOptions = [
    { value: '', label: 'すべて' },
    { value: 'pending', label: '保留中' },
    { value: 'confirmed', label: '確認済み' },
    { value: 'shipped', label: '発送済み' },
    { value: 'delivered', label: '配送完了' },
    { value: 'cancelled', label: 'キャンセル' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-8 text-2xl font-bold text-base-900">注文管理</h1>
      <div className="mb-6">
        <Select
          id="status-filter"
          label="ステータス"
          options={statusOptions}
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
        />
      </div>
      <DataView
        data={data}
        isLoading={isLoading}
        error={error ?? undefined}
        loadingMessage="注文一覧を読み込み中..."
        emptyCheck={(d) => d.orders.length === 0}
        emptyMessage="注文がありません"
      >
        {(d) => (
          <div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-base-900/10">
                <thead>
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium text-base-900/60">注文ID</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-base-900/60">注文日</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-base-900/60">商品数</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-base-900/60">合計</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-base-900/60">ステータス</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-base-900/60">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-900/10">
                  {d.orders.map((order) => (
                    <tr key={order.id}>
                      <td className="px-4 py-3 text-sm text-base-900">{order.id.slice(0, 8)}...</td>
                      <td className="px-4 py-3 text-sm text-base-900">{formatDate(new Date(order.createdAt))}</td>
                      <td className="px-4 py-3 text-sm text-base-900">{order.items.length}点</td>
                      <td className="px-4 py-3 text-sm font-medium text-base-900">{formatPrice(order.total)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={order.status} statusColors={orderStatusColors} statusLabels={orderStatusLabels} />
                      </td>
                      <td className="px-4 py-3">
                        <Button variant="ghost" onClick={() => router.push(`/admin/orders/${order.id}`)}>詳細</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={d.pagination.page}
              limit={d.pagination.limit}
              total={d.pagination.total}
              totalPages={d.pagination.totalPages}
              onPageChange={(page) => setCurrentPage(page)}
            />
          </div>
        )}
      </DataView>
    </div>
  );
}
