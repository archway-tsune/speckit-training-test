# 注文 API 契約: 003-order-management

## 契約変更: OrderSchema

### 変更内容

`src/contracts/orders.ts` の `OrderSchema` から `totalAmount` を削除し、`subtotal`、`tax`、`total` の3フィールドを追加する。

```
変更前:
  totalAmount: z.number().int().min(0)

変更後:
  subtotal: z.number().int().min(0)   // 税抜小計
  tax: z.number().int().min(0)        // 消費税（10%、端数切り捨て）
  total: z.number().int().min(0)      // 税込合計（subtotal + tax）
```

### OrderRepository.create の引数変更

```
変更前:
  create(data: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Promise<Order>

変更後（Orderの型変更により自動追従）:
  data.subtotal, data.tax, data.total を受け取る
```

## エンドポイント一覧

### GET /api/orders — 注文一覧取得

- **認証**: 必須（buyer: 自分の注文のみ、admin: 全注文）
- **入力**: GetOrdersInputSchema（page, limit, status, userId）
- **出力**: GetOrdersOutputSchema（orders[], pagination）
- **既存エンドポイント**: 変更なし（createRouteHandler への移行を除く）

### GET /api/orders/:id — 注文詳細取得

- **認証**: 必須（buyer: 自分の注文のみ、admin: 全注文）
- **入力**: GetOrderByIdInputSchema（id）
- **出力**: GetOrderByIdOutputSchema（= OrderSchema）
- **既存エンドポイント**: 変更なし

### POST /api/orders — 注文作成

- **認証**: buyer のみ
- **入力**: CreateOrderInputSchema（confirmed: true）
- **出力**: CreateOrderOutputSchema（= OrderSchema）
- **ビジネスロジック**:
  1. カート取得（CartFetcher.getByUserId）
  2. カート空チェック → EmptyCartError
  3. 小計算出: `subtotal = Σ(item.price × item.quantity)` = カートの subtotal
  4. 税計算: `tax = Math.floor(subtotal * 0.1)`
  5. 合計算出: `total = subtotal + tax`
  6. 注文作成（OrderRepository.create）
  7. カートクリア（CartFetcher.clear）
- **既存エンドポイント**: ビジネスロジック変更あり（税計算追加）

### PATCH /api/orders/:id — ステータス更新

- **認証**: admin のみ
- **入力**: UpdateOrderStatusInputSchema（id, status）
- **出力**: UpdateOrderStatusOutputSchema（= OrderSchema）
- **ビジネスロジック**:
  1. 注文取得 → NotFoundError
  2. ステートマシン検証: `validateStatusTransition(current, target)` → InvalidStatusTransitionError
  3. ステータス更新（OrderRepository.updateStatus）
- **既存エンドポイント**: ビジネスロジック変更あり（ステートマシン関数の導入）

## ドメイン UI コンポーネント

### OrderList（購入者注文一覧）

- **Props**: `{ orders: Order[], pagination: PaginationData, onPageChange: (page: number) => void, onOrderClick: (orderId: string) => void }`
- **表示**: 注文ID先頭8桁、注文日（formatDate）、商品数、合計金額（formatPrice）、ステータス（StatusBadge）
- **操作**: ページネーション、注文クリックで詳細遷移

### OrderDetail（購入者注文詳細）

- **Props**: `{ order: Order, onBack: () => void }`
- **表示**: 注文ID、注文日時（formatDateTime）、ステータス（StatusBadge）、商品一覧（商品名・単価・数量・小計）、小計・消費税・合計金額（formatPrice）
- **操作**: 戻るボタン（BackButton）

### 管理者向けコンポーネント

管理者ページは page.tsx 内でインライン実装する（ドメイン UI Mapping に管理者コンポーネントの定義がないため）。

- 管理者注文一覧: `admin/orders/page.tsx` — ステータスフィルタ（Select）+ 注文テーブル + ページネーション
- 管理者注文詳細: `admin/orders/[id]/page.tsx` — 注文詳細表示 + ステータス更新（ConfirmDialog 付き）

## ステートマシン関数

```typescript
// src/domains/orders/api/index.ts 内に実装
function validateStatusTransition(current: OrderStatus, target: OrderStatus): void {
  const validTargets = ValidStatusTransitions[current];
  if (!validTargets.includes(target)) {
    throw new InvalidStatusTransitionError(
      `ステータスを ${current} から ${target} に変更できません`
    );
  }
}
```
