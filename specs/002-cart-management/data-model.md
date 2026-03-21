# データモデル: カート管理 (002-cart-management)

## エンティティ

### Cart（カート）

購入者ごとに1つ存在するカート。

| フィールド | 型 | 制約 | 説明 |
|-----------|-----|------|------|
| id | UUID | 必須, 自動生成 | カート識別子 |
| userId | UUID | 必須 | 購入者ID（セッションから取得） |
| items | CartItem[] | 必須 | カート内商品リスト |
| subtotal | integer | >= 0 | 商品合計金額（税抜） |
| tax | integer | >= 0 | 消費税（subtotal × 10%、端数切り捨て） |
| total | integer | >= 0 | 総合計（subtotal + tax） |
| itemCount | integer | >= 0 | 商品数（items の quantity 合計） |
| createdAt | datetime | 必須, 自動 | 作成日時 |
| updatedAt | datetime | 必須, 自動 | 更新日時 |

**税計算ルール**: `tax = Math.floor(subtotal * 0.1)`, `total = subtotal + tax`

### CartItem（カートアイテム）

カート内の1商品行。同一商品は1つのアイテムにまとめる。

| フィールド | 型 | 制約 | 説明 |
|-----------|-----|------|------|
| productId | UUID | 必須 | 商品ID |
| productName | string | 必須 | 商品名（表示用スナップショット） |
| price | integer | >= 0 | 単価（追加時点の価格スナップショット） |
| imageUrl | string (URL) | 任意 | 商品画像URL |
| stock | integer | >= 0 | 現在の在庫数（UI の数量上限制御用） |
| quantity | integer | 1〜99 | 数量 |
| addedAt | datetime | 必須, 自動 | カートへの追加日時 |

### Product（商品）— 参照のみ

カタログドメインで定義済み。カート操作時に在庫チェックのために参照する。

| フィールド | 型 | 説明 |
|-----------|-----|------|
| id | UUID | 商品ID |
| name | string | 商品名 |
| price | integer | 価格 |
| imageUrl | string? | 画像URL |
| stock | integer | 在庫数 |
| status | 'published' \| 'draft' | 公開状態 |

## リレーション

```
User (1) ──── (0..1) Cart (1) ──── (0..*) CartItem (*..) ──── (1) Product
```

- 1ユーザーにつき最大1カート
- 1カートに複数の CartItem（同一商品は quantity で集約）
- CartItem は Product を参照（productId で関連）
- Product の name/price/imageUrl/stock は CartItem 追加・取得時にスナップショットとして取得

## 状態遷移

カートは明示的な状態フィールドを持たない。以下の暗黙的な状態が存在する:

```
[空カート] ── addToCart ──▶ [商品ありカート] ── removeFromCart(最後の1商品) ──▶ [空カート]
                              │
                              ├── addToCart (同一商品) ──▶ quantity 増加
                              ├── addToCart (別商品) ──▶ アイテム追加
                              ├── updateCartItem ──▶ quantity 変更
                              └── removeFromCart ──▶ アイテム削除
```

## バリデーションルール

| ルール | 対象 | 条件 |
|--------|------|------|
| 数量範囲 | CartItem.quantity | 1 ≤ quantity ≤ 99 |
| 在庫上限 | CartItem.quantity | quantity ≤ Product.stock |
| 商品公開状態 | addToCart | Product.status = 'published' のみ追加可 |
| 商品存在確認 | addToCart | Product が存在すること |
| 認証必須 | 全操作 | buyer ロールでログイン済みであること |
