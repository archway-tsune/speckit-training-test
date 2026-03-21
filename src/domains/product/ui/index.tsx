// @see barrel: Layout, Header, Footer, NavLink, ToastProvider, useToast, ConfirmDialog, Loading, Error, Empty, AlertBanner, ProductCard, ImagePlaceholder, QuantitySelector, Button, FormField, TextInput, TextArea, Select, SearchBar, ButtonProps, Pagination, BackButton, PaginationData, StatusBadge, orderStatusLabels, orderStatusColors, DataView, DataViewProps, Forbidden, LoginPage, LogoutPage, isAdmin, isBuyer, allowAny, AdminLayout, BuyerLayout, useFetch, useFormSubmit, formatPrice, formatDateTime, formatDate, deserializeDates, emitCartUpdated (@/components)
/**
 * Product ドメイン - UI コンポーネント（管理者向け商品管理）
 */
import { useState } from 'react';
import type { Product } from '@/contracts/catalog';
import { Button, Pagination, TextInput, TextArea, AlertBanner, formatPrice } from '@/components';


/**
 * AdminProductList - 管理者向け商品一覧テーブル
 */
export interface AdminProductListProps {
  products: Product[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  onStatusChange: (id: string, status: Product['status']) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string) => void;
  onPageChange: (page: number) => void;
  onNewProduct: () => void;
}

export function AdminProductList(props: AdminProductListProps): React.ReactElement {
  const { products, pagination, onStatusChange, onDelete, onEdit, onPageChange, onNewProduct } = props;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">商品管理</h1>
        <Button onClick={onNewProduct}>新規登録</Button>
      </div>

      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b text-left text-sm text-base-900/60">
            <th className="pb-3 font-medium">商品名</th>
            <th className="pb-3 font-medium">価格（税抜）</th>
            <th className="pb-3 font-medium">在庫数</th>
            <th className="pb-3 font-medium">ステータス</th>
            <th className="pb-3 font-medium">操作</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id} data-testid="product-row" className="border-b">
              <td className="py-3">{product.name}</td>
              <td className="py-3">{formatPrice(product.price)}</td>
              <td className="py-3">{product.stock}</td>
              <td className="py-3">
                <select
                  data-testid="status-select"
                  value={product.status}
                  onChange={(e) => onStatusChange(product.id, e.target.value as Product['status'])}
                  className="rounded border px-2 py-1 text-sm"
                >
                  <option value="draft">下書き</option>
                  <option value="published">公開中</option>
                  <option value="archived">アーカイブ</option>
                </select>
              </td>
              <td className="py-3">
                <div className="flex gap-2">
                  <Button
                    data-testid="edit-button"
                    variant="secondary"
                    onClick={() => onEdit(product.id)}
                  >
                    編集
                  </Button>
                  <Button
                    data-testid="delete-button"
                    variant="danger"
                    onClick={() => onDelete(product.id)}
                  >
                    削除
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <Pagination
        page={pagination.page}
        limit={pagination.limit}
        total={pagination.total}
        totalPages={pagination.totalPages}
        onPageChange={onPageChange}
      />
    </div>
  );
}

/**
 * AdminProductForm - 管理者向け商品登録・編集フォーム
 */
export interface AdminProductFormProps {
  product?: Product;
  onSubmit: (data: { name: string; price: number; description?: string; imageUrl?: string; stock?: number }) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
  error?: string | null;
}

export function AdminProductForm(props: AdminProductFormProps): React.ReactElement {
  const { product, onSubmit, onCancel, isSubmitting, error } = props;
  const [name, setName] = useState(product?.name ?? '');
  const [price, setPrice] = useState(product?.price?.toString() ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? '');
  const [stock, setStock] = useState(product?.stock?.toString() ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      name,
      price: Number(price),
      description: description || undefined,
      imageUrl: imageUrl || undefined,
      stock: stock ? Number(stock) : undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <h1 className="mb-6 text-2xl font-bold">{product ? '商品編集' : '商品登録'}</h1>
      <AlertBanner message={error} variant="error" />
      <div className="space-y-4">
        <TextInput
          id="name"
          label="商品名"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <TextInput
          id="price"
          label="価格（税抜）"
          type="number"
          required
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
        <TextArea
          id="description"
          label="説明"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <TextInput
          id="imageUrl"
          label="画像URL"
          type="url"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
        />
        <TextInput
          id="stock"
          label="在庫数"
          type="number"
          value={stock}
          onChange={(e) => setStock(e.target.value)}
        />
      </div>
      <div className="mt-6 flex gap-4">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? '送信中...' : product ? '保存' : '登録'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          キャンセル
        </Button>
      </div>
    </form>
  );
}
