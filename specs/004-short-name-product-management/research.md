# リサーチ: 商品管理機能

**ブランチ**: `004-short-name-product-management`
**作成日**: 2026-03-21

## CQRS ドメイン分離戦略

### Decision: catalog ドメインを読み取り専用、product ドメインを書き込み専用として分離する

**Rationale**: ユーザー指定の CQRS 方針に従い、関心の分離を実現する。catalog は購入者向け閲覧（読み取り）、product は管理者向け CRUD（書き込み）。同一のインメモリストアを共有するが、リポジトリインターフェースを読み取り用・書き込み用に分割する。

**Alternatives considered**:
1. 単一ドメインに読み書き両方を残す → 却下。ドメインの責務が肥大化し、購入者向けと管理者向けの変更が相互に影響する
2. ストアも完全分離する → 却下。spec の前提条件「商品データストアはカタログドメインと共有」に反する。CQRS はインターフェースの分離であり、ストアの分離ではない

### 具体的な分離方針:

1. **契約分離**:
   - `src/contracts/catalog.ts`: Product エンティティ（共有）+ 読み取りスキーマ（GetProducts, GetProductById）+ `ProductReadRepository` インターフェース（findAll, findById, count のみ）
   - `src/contracts/product.ts`: 書き込みスキーマ（CreateProduct, UpdateProduct, DeleteProduct）+ 管理者向け読み取りスキーマ（GetAdminProducts, GetAdminProductById）+ `ProductWriteRepository` インターフェース（create, update, delete）

2. **リポジトリ分離**:
   - `src/infrastructure/repositories/product.ts`: 同一ストアから `productReadRepository`（ProductReadRepository 実装）と `productWriteRepository`（ProductWriteRepository 実装）を個別にエクスポート

3. **ドメイン分離**:
   - `src/domains/catalog/api/index.ts`: getProducts, getProductById のみ。createProduct/updateProduct/deleteProduct スタブを削除。CatalogContext は ProductReadRepository のみ使用
   - `src/domains/product/api/index.ts`: 新規。listProducts, getProduct, createProduct, updateProduct, deleteProduct。ProductContext は ProductReadRepository + ProductWriteRepository を使用

4. **API Route 分離**:
   - `/api/catalog/products` GET: 維持（購入者向け読み取り）、POST を削除
   - `/api/catalog/products/[id]` GET: 維持（購入者向け読み取り）、PUT/DELETE を削除
   - `/api/admin/products` GET + POST: 新規（管理者向け一覧・登録）
   - `/api/admin/products/[id]` GET + PUT + DELETE: 新規（管理者向け詳細・更新・削除）

## ステータス変更 API 設計

### Decision: ステータス変更は updateProduct（PUT /api/admin/products/[id]）の部分更新で処理する

**Rationale**: FR-003 のインラインステータス変更は `{ status: 'published' }` のみを送信する PUT リクエストで実現できる。既存の UpdateProduct スキーマが部分更新（全フィールド optional）をサポートしているため、専用エンドポイントは不要。

**Alternatives considered**:
1. 専用 `PATCH /api/admin/products/[id]/status` エンドポイント → 却下。API の数が不必要に増え、PUT の部分更新で十分対応可能
2. 専用 `updateProductStatus` ユースケース関数 → 却下。updateProduct の部分更新で同一のビジネスロジックをカバーでき、コードの重複を避けられる

## 管理者向け商品一覧のデフォルト件数

### Decision: 管理者向け一覧は 1 ページあたり 20 件をデフォルトとする

**Rationale**: FR-002 で「1ページあたり20件」と明記。購入者向けカタログ（デフォルト12件、カード表示）とは異なる表示形式（テーブル）のため、独立したスキーマで limit デフォルト値を 20 に設定する。

## Barrel Exports 照合

| UI 要件                          | 該当コンポーネント                     | Description 一致箇所                                                           |
|----------------------------------|----------------------------------------|--------------------------------------------------------------------------------|
| テーブル形式の商品一覧           | 該当なし                               | —（ドメイン UI で独自実装）                                                    |
| ステータスドロップダウン         | Select                                 | セレクトフィールド。options 配列でプルダウン生成                                |
| ページネーション                 | Pagination                             | ページネーションコンポーネント。前へ/次へボタン                                 |
| 新規登録ボタン                   | Button                                 | 汎用ボタンコンポーネント。variant で外観切替                                   |
| 削除ボタン                       | Button (variant=danger)                | variant（danger）で外観切替                                                    |
| 確認ダイアログ（削除）           | ConfirmDialog                          | 確認ダイアログコンポーネント。danger/default バリアント対応                     |
| 商品登録・編集フォーム           | TextInput, TextArea, Select, FormField | テキスト入力/テキストエリア/セレクト。FormField でラップ済み                   |
| バリデーションエラー表示         | AlertBanner                            | エラー/成功バリアントのバナー。バリデーションエラーの表示に使用                 |
| ローディング表示                 | DataView (Loading 内包)                | データ取得状態に応じてローディング・エラー・空・データ表示を切り替える           |
| 404エラー表示                    | Error (DataView 内包)                  | エラー表示コンポーネント。DataView 内部で自動使用                              |
| 権限拒否画面                     | Forbidden                              | 権限不足表示コンポーネント。認可失敗時に表示                                   |
| 戻る/キャンセルボタン            | BackButton                             | 戻るボタンコンポーネント。一覧への戻り導線に使用                               |
| ステータスバッジ                 | StatusBadge                            | 汎用ステータス表示。statusColors・statusLabels を渡して任意ステータスに対応     |

### UI Decision:

- **テーブル表示**: barrel に汎用テーブルコンポーネントは存在しない。OrderList（orders ドメイン）と同様にドメイン UI で HTML `<table>` を独自実装する
- **ステータスドロップダウン（一覧内インライン変更）**: Select コンポーネントは FormField ラップ付きのため、テーブル内インライン使用には不向き。テーブルセル内では `<select>` を直接使用し、onChange で即時 PUT リクエストを発火するパターンとする。ただしフォーム内のステータス選択には Select コンポーネントを使用する
- **その他**: すべて barrel コンポーネントを使用（独自実装禁止）

## 商品ステータス定数マップ

### Decision: product ドメインで productStatusLabels / productStatusColors を定義する

**Rationale**: 注文ドメインの orderStatusLabels/orderStatusColors と同様のパターン。ただし barrel に既成マップは存在しないため、product ドメイン UI 内でドメイン固有の定数として定義する。StatusBadge の statusColors/statusLabels props に渡して使用する。

```
draft    → 「下書き」  → gray 系
published → 「公開中」  → green 系
archived → 「アーカイブ」→ yellow 系
```

## 「既存で対応済み」検証

### catalog ドメインの getProducts — 管理者向けリスト

**確認**: `src/domains/catalog/api/index.ts` の getProducts は `session.role === 'buyer'` でフィルタリングを分岐している。管理者の場合は全ステータスの商品を取得可能。ただし:
- デフォルト limit は 12（管理者向けは 20 が必要）
- keyword 検索は本スコープ外
- 管理者一覧は product ドメインの独立ユースケースとして新規実装する（catalog ドメインのユースケースは再利用しない）

### AdminLayout — 認可チェック

**確認**: architecture.md の AdminLayout は「セッションチェック・ロールベースアクセス制御を自動処理」。FR-015（buyer 権限のアクセス拒否）は AdminLayout の標準機能でカバーされる。追加の認可ロジックは不要。ただし API レベルでも admin ロールの認可チェック（RBAC 二重防御）は必須。
