# データモデル: カタログ閲覧機能

## エンティティ

### Product（変更）

既存の Product エンティティに `stock` フィールドを追加する。

| フィールド | 型 | 必須 | バリデーション | 備考 |
|-----------|-----|------|--------------|------|
| id | string (UUID) | ✅ | UUID形式 | 自動生成 |
| name | string | ✅ | 1〜200文字 | 商品名 |
| price | number | ✅ | 0以上の整数 | 税込価格（円） |
| description | string | ❌ | 最大2000文字 | 商品説明文 |
| imageUrl | string | ❌ | URL形式 | 商品画像URL（未設定時はプレースホルダー表示） |
| stock | number | ✅ | 0以上の整数 | **新規追加**: 在庫数（0 = 在庫切れ） |
| status | enum | ✅ | draft/published/archived | 商品ステータス |
| createdAt | Date | ✅ | — | 作成日時（自動） |
| updatedAt | Date | ✅ | — | 更新日時（自動） |

### GetProductsInput（変更）

| フィールド | 型 | 必須 | デフォルト | 備考 |
|-----------|-----|------|----------|------|
| page | number | ❌ | 1 | ページ番号（1始まり） |
| limit | number | ❌ | 12 | **変更**: デフォルト20→12 |
| status | ProductStatus | ❌ | — | ステータスフィルタ |
| keyword | string | ❌ | — | **新規追加**: 検索キーワード（商品名・説明文の部分一致） |

### ProductRepository（変更）

| メソッド | 変更内容 |
|---------|---------|
| findAll(params) | params に `keyword?: string` 追加 |
| count(status?, keyword?) | `keyword?: string` パラメータ追加 |

## 状態遷移

Product の stock に関する状態遷移はない（本機能は参照のみ）。在庫数の変更はカート・注文機能のスコープ。

## リレーション

本機能では Product は単独エンティティとして扱う。カートとの連携は API 経由（FR-016: カートに追加ボタンは POST /api/cart/items へリクエスト送信のみ）。
