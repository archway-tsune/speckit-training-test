// @see barrel: Layout, Header, Footer, ToastProvider, useToast, ConfirmDialog, Loading, Error, Empty, AlertBanner, ProductCard, ImagePlaceholder, QuantitySelector, Button, FormField, TextInput, TextArea, Select, SearchBar, Pagination, BackButton, StatusBadge, orderStatusLabels, orderStatusColors, DataView, Forbidden, LoginPage, LogoutPage, isAdmin, isBuyer, allowAny, AdminLayout, BuyerLayout, useFetch, useFormSubmit, formatPrice, formatDateTime, formatDate, deserializeDates, emitCartUpdated (@/components)
/**
 * Orders ドメイン - UI 実装
 */
import type { Order } from '@/contracts/orders';
import type { PaginationData } from '@/components/navigation/Pagination';
import { Pagination } from '@/components/navigation/Pagination';
import { BackButton } from '@/components/navigation/BackButton';
import { StatusBadge } from '@/components/data-display/StatusBadge';
import { orderStatusLabels, orderStatusColors } from '@/components/data-display/order-status';
import { formatPrice, formatDateTime } from '@/components/utils/format';

export interface OrderListProps {
  orders: Order[];
  pagination: PaginationData | null;
  onOrderClick?: (id: string) => void;
  onPageChange?: (page: number) => void;
}

export interface OrderDetailProps {
  order: Order;
  onBack?: () => void;
}

export function OrderList({ orders, pagination, onOrderClick, onPageChange }: OrderListProps) {
  return (
    <div>
      <table className="w-full">
        <thead>
          <tr className="border-b text-left text-sm text-base-900/60">
            <th className="pb-3 font-medium">注文ID</th>
            <th className="pb-3 font-medium">注文日</th>
            <th className="pb-3 font-medium">商品数</th>
            <th className="pb-3 font-medium">合計金額</th>
            <th className="pb-3 font-medium">ステータス</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr
              key={order.id}
              data-testid="order-row"
              className={`border-b${onOrderClick ? ' cursor-pointer hover:bg-base-100 transition-colors' : ''}`}
              onClick={onOrderClick ? () => onOrderClick(order.id) : undefined}
            >
              <td className="py-4 text-sm">{order.id.slice(0, 8)}</td>
              <td className="py-4 text-sm">{formatDateTime(order.createdAt)}</td>
              <td className="py-4 text-sm">{order.items.reduce((sum, item) => sum + item.quantity, 0)}点</td>
              <td className="py-4 text-sm">{formatPrice(order.total)}</td>
              <td className="py-4">
                <StatusBadge
                  status={order.status}
                  statusColors={orderStatusColors}
                  statusLabels={orderStatusLabels}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {pagination && onPageChange && (
        <Pagination
          page={pagination.page}
          limit={pagination.limit}
          total={pagination.total}
          totalPages={pagination.totalPages}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
}

export function OrderDetail({ order, onBack }: OrderDetailProps) {
  return (
    <div>
      {onBack && <BackButton label="注文一覧に戻る" onClick={onBack} />}

      <div className="rounded-lg border border-base-900/10 bg-white p-6">
        <div className="mb-6 flex items-center gap-4">
          <h2 className="text-lg font-semibold">{order.id}</h2>
          <StatusBadge
            status={order.status}
            statusColors={orderStatusColors}
            statusLabels={orderStatusLabels}
          />
        </div>

        <p className="mb-6 text-sm text-base-900/60">
          注文日時: {formatDateTime(order.createdAt)}
        </p>

        <table className="mb-6 w-full">
          <thead>
            <tr className="border-b text-left text-sm text-base-900/60">
              <th className="pb-3 font-medium">商品名</th>
              <th className="pb-3 font-medium">単価</th>
              <th className="pb-3 font-medium">数量</th>
              <th className="pb-3 font-medium text-right">小計</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.productId} className="border-b">
                <td className="py-3 text-sm">{item.productName}</td>
                <td className="py-3 text-sm">{formatPrice(item.price)}</td>
                <td className="py-3 text-sm">{item.quantity}</td>
                <td className="py-3 text-right text-sm">{formatPrice(item.price * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="space-y-2 border-t border-base-900/10 pt-4 text-right">
          <p className="text-sm">小計: {formatPrice(order.subtotal)}</p>
          <p className="text-sm">消費税: {formatPrice(order.tax)}</p>
          <p className="text-lg font-semibold">合計: {formatPrice(order.total)}</p>
        </div>
      </div>
    </div>
  );
}
