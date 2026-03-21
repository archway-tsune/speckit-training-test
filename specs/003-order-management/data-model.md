# データモデル: 注文機能 (003-order-management)

## エンティティ

### Order（注文）

| フィールド | 型 | 制約 | 説明 |
|-----------|-----|------|------|
| id | UUID | 必須、一意 | 注文ID |
| userId | UUID | 必須 | 購入者ID |
| items | OrderItem[] | 必須、1件以上 | 注文明細 |
| subtotal | 整数 | 必須、0以上 | 税抜小計（円） |
| tax | 整数 | 必須、0以上 | 消費税（10%、端数切り捨て） |
| total | 整数 | 必須、0以上 | 税込合計（subtotal + tax） |
| status | OrderStatus | 必須 | 注文ステータス |
| createdAt | 日時 | 必須 | 注文日時 |
| updatedAt | 日時 | 必須 | 更新日時 |

**ビジネスルール**:
- `tax = Math.floor(subtotal * 0.1)`（消費税10%、端数切り捨て）
- `total = subtotal + tax`
- `subtotal = Σ(item.price × item.quantity)` — カートの税抜小計から転記

### OrderItem（注文明細）

| フィールド | 型 | 制約 | 説明 |
|-----------|-----|------|------|
| productId | UUID | 必須 | 商品ID |
| productName | 文字列 | 必須 | 商品名（注文時点のスナップショット） |
| price | 整数 | 必須、0以上 | 単価（円、注文時点のスナップショット） |
| quantity | 整数 | 必須、1以上 | 数量 |

### OrderStatus（注文ステータス — ステートマシン）

```
                 ┌─────────────────────────────────────────────────────────┐
                 │                    ステートマシン                         │
                 │                                                         │
                 │  pending ──→ confirmed ──→ shipped ──→ delivered        │
                 │    │              │                        (終了状態)    │
                 │    │              │                                      │
                 │    └──→ cancelled ←┘                                    │
                 │          (終了状態)                                      │
                 │                                                         │
                 └─────────────────────────────────────────────────────────┘
```

| 現在のステータス | 遷移可能先 |
|-----------------|-----------|
| pending（保留中） | confirmed, cancelled |
| confirmed（確認済み） | shipped, cancelled |
| shipped（発送済み） | delivered |
| delivered（配送完了） | （遷移不可） |
| cancelled（キャンセル） | （遷移不可） |

**ビジネスルール**:
- 初期ステータスは `pending`
- `delivered` と `cancelled` は終了状態（遷移不可）
- ステータス更新は管理者（admin）のみ実行可能
- 不正な遷移は `InvalidStatusTransitionError` でスロー

## リレーションシップ

- Order → OrderItem: 1対多（注文は1つ以上の明細を持つ）
- Order → User: 多対1（購入者は複数の注文を持つ）
- Order → Cart: 注文作成時にカートから転記し、カートをクリア（参照関係ではなくフロー上の依存）

## 既存契約との差分

### OrderSchema 変更が必要

**現在**: `totalAmount: z.number().int().min(0)` — 単一の金額フィールド

**変更後**:
- `subtotal: z.number().int().min(0)` — 税抜小計
- `tax: z.number().int().min(0)` — 消費税
- `total: z.number().int().min(0)` — 税込合計

**影響範囲**:
- `src/contracts/orders.ts` — OrderSchema の更新
- `src/infrastructure/repositories/order.ts` — create メソッドの引数変更
- `src/domains/orders/api/index.ts` — createOrder で税計算追加
- API Route は contracts 経由の型で自動追従
