# データモデル: 商品管理機能

**ブランチ**: `004-short-name-product-management`
**作成日**: 2026-03-21

## エンティティ

### Product（商品）— 既存エンティティ

カタログドメインと共有する中核エンティティ。本機能では管理者向けの CRUD 操作を追加する。

| フィールド    | 型                          | 必須 | バリデーション                                | 備考                     |
|---------------|-----------------------------|----|-----------------------------------------------|--------------------------|
| id            | string (UUID)               | ✅  | UUID v4 形式                                  | 自動生成                 |
| name          | string                      | ✅  | 1〜200 文字                                   | 商品名                   |
| price         | number (integer)            | ✅  | 0 以上の整数                                  | 税抜価格                 |
| description   | string \| undefined         | —   | 最大 2000 文字                                | 商品説明                 |
| imageUrl      | string \| undefined         | —   | 有効な URL 形式                               | 商品画像 URL             |
| stock         | number (integer)            | ✅  | 0 以上の整数                                  | 在庫数（デフォルト 0）   |
| status        | ProductStatus               | ✅  | 'draft' \| 'published' \| 'archived'         | 商品ステータス           |
| createdAt     | Date                        | ✅  | —                                             | 作成日時（自動）         |
| updatedAt     | Date                        | ✅  | —                                             | 更新日時（自動）         |

### ProductStatus（商品ステータス）— 既存列挙型

| 値         | 日本語ラベル | 説明                           |
|------------|-------------|--------------------------------|
| draft      | 下書き       | 新規登録時のデフォルトステータス |
| published  | 公開中       | 購入者に表示される状態           |
| archived   | アーカイブ   | 非公開だが削除はされていない状態 |

## 状態遷移

```text
draft ⇄ published ⇄ archived
draft ⇄ archived
```

全ステータス間の遷移が可能（制限なし）。

## リポジトリインターフェース（CQRS 分離）

### ProductReadRepository（読み取り専用 — catalog 契約）

| メソッド   | 引数                                                     | 戻り値                   |
|------------|----------------------------------------------------------|--------------------------|
| findAll    | { status?, offset, limit, keyword? }                     | Promise\<Product[]\>     |
| findById   | id: string                                               | Promise\<Product \| null\> |
| count      | status?: ProductStatus, keyword?: string                 | Promise\<number\>        |

### ProductWriteRepository（書き込み専用 — product 契約）

| メソッド | 引数                                                           | 戻り値               |
|----------|----------------------------------------------------------------|----------------------|
| create   | data: Omit\<Product, 'id' \| 'createdAt' \| 'updatedAt'\>     | Promise\<Product\>   |
| update   | id: string, data: Partial\<Omit\<Product, 'id' \| 'createdAt' \| 'updatedAt'\>\> | Promise\<Product\>   |
| delete   | id: string                                                     | Promise\<void\>      |

## ストレージ

- **インメモリストア**: `createStore<Product>('products', ...)` を使用（HMR 対応）
- **共有**: catalog ドメイン（読み取り）と product ドメイン（書き込み）が同一ストアインスタンスを参照
- **シードデータ**: `PRODUCTS` 配列（16 件）— 既存のまま維持
