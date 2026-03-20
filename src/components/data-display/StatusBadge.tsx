/**
 * StatusBadge コンポーネント
 * 汎用ステータス表示。badge（ピル型インラインバッジ）と overlay（親要素右上に配置されるピル型バッジ）の 2 variant を提供。
 * statusColors・statusLabels を渡して任意のステータス（在庫状態・注文状態等）に対応。
 *
 * 使用例:
 * - 注文一覧のステータス表示（badge variant）
 * - 注文詳細のステータス表示（badge variant）
 * - 商品画像右上のステータスバッジ表示（overlay variant）
 */

// ─────────────────────────────────────────────────────────────────
// 型定義
// ─────────────────────────────────────────────────────────────────

export interface StatusBadgeProps {
  /** ステータス値 */
  status: string;
  /** ステータスごとのTailwind CSSカラークラス */
  statusColors: Record<string, string>;
  /** ステータスごとの表示ラベル */
  statusLabels: Record<string, string>;
  /** 表示バリアント。badge: ピル型インラインバッジ、overlay: 親要素右上に配置されるピル型バッジ @default 'badge' */
  variant?: 'badge' | 'overlay';
  /** 追加の CSS クラス */
  className?: string;
}

// ─────────────────────────────────────────────────────────────────
// スタイル
// ─────────────────────────────────────────────────────────────────

const pillBase = 'inline-block rounded-full px-3 py-1 text-xs font-medium';
const defaultBadgeColors = 'bg-base-100 text-base-900';
const defaultOverlayColors = 'bg-gray-600 text-white';

// ─────────────────────────────────────────────────────────────────
// コンポーネント
// ─────────────────────────────────────────────────────────────────

/** 汎用ステータス表示。badge（ピル型インラインバッジ）と overlay（親要素右上に配置されるピル型バッジ）の 2 variant を提供。statusColors・statusLabels を渡して任意のステータス（在庫状態・注文状態等）に対応。orderStatusLabels/orderStatusColors と組み合わせ可。overlay 使用時は親要素に position: relative が必要 */
export function StatusBadge({
  status,
  statusColors,
  statusLabels,
  variant = 'badge',
  className,
}: StatusBadgeProps) {
  const isOverlay = variant === 'overlay';
  const defaultColors = isOverlay ? defaultOverlayColors : defaultBadgeColors;
  const colorClass = statusColors[status] ?? defaultColors;
  const label = statusLabels[status] ?? status;

  const variantClass = isOverlay
    ? `absolute top-2 right-2 z-10 ${pillBase} ${colorClass}`
    : `${pillBase} ${colorClass}`;

  const baseClass = className ? `${variantClass} ${className}` : variantClass;

  return (
    <span
      data-testid="status-badge"
      role="status"
      className={baseClass}
    >
      {label}
    </span>
  );
}
