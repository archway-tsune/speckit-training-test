# API 契約: 商品管理機能

**ブランチ**: `004-short-name-product-management`
**作成日**: 2026-03-21

## 契約ファイルの変更方針

### CQRS 分離に伴う変更

#### `src/contracts/catalog.ts`（既存 — リファクタリング）

**変更内容**:
1. `ProductRepository` を `ProductReadRepository` にリネーム（read メソッドのみ残す）
2. Create/Update/Delete 系スキーマを削除（product 契約に移動）
3. Product エンティティ・ProductStatus・読み取りスキーマは維持

**削除するエクスポート**:
- `CreateProductInputSchema`, `CreateProductInput`, `CreateProductOutputSchema`, `CreateProductOutput`
- `UpdateProductInputSchema`, `UpdateProductInput`, `UpdateProductOutputSchema`, `UpdateProductOutput`
- `DeleteProductInputSchema`, `DeleteProductInput`, `DeleteProductOutputSchema`, `DeleteProductOutput`

**変更するエクスポート**:
- `ProductRepository` → `ProductReadRepository`（create, update, delete メソッドを削除）

**維持するエクスポート**:
- `ProductStatusSchema`, `ProductStatus`
- `ProductSchema`, `Product`
- `GetProductsInputSchema`, `GetProductsInput`, `GetProductsOutputSchema`, `GetProductsOutput`
- `GetProductByIdInputSchema`, `GetProductByIdInput`, `GetProductByIdOutputSchema`, `GetProductByIdOutput`

#### `src/contracts/product.ts`（新規作成）

管理者向け商品管理の書き込み契約と管理者向け読み取り契約を定義する。

---

## 新規契約: `src/contracts/product.ts`

### 管理者向け商品一覧取得

**エンドポイント**: `GET /api/admin/products`
**認可**: admin ロール必須

```
GetAdminProductsInputSchema:
  page: number (coerce, int, min 1, default 1)
  limit: number (coerce, int, min 1, max 100, default 20)
  status: ProductStatus (optional)

GetAdminProductsOutputSchema:
  products: Product[]
  pagination:
    page: number
    limit: number
    total: number
    totalPages: number
```

**テスト要件**:
- 入力スキーマのバリデーション（page < 1, limit > 100 で拒否）
- デフォルト値（page=1, limit=20）
- status フィルタリング（draft/published/archived, 未指定で全件）
- ページネーション計算の正確性

### 管理者向け商品詳細取得

**エンドポイント**: `GET /api/admin/products/[id]`
**認可**: admin ロール必須

```
GetAdminProductByIdInputSchema:
  id: string (uuid)

GetAdminProductByIdOutputSchema: Product
```

**テスト要件**:
- 存在する商品 ID で商品が返される
- 存在しない ID で NotFoundError
- draft/archived ステータスの商品も取得可能（catalog と異なり published フィルタなし）

### 商品登録

**エンドポイント**: `POST /api/admin/products`
**認可**: admin ロール必須

```
CreateProductInputSchema:
  name: string (min 1, max 200, message: '商品名を入力してください' / '商品名は200文字以内で入力してください')
  price: number (int, min 0, message: '価格は0以上で入力してください')
  description: string (max 2000, message: '商品説明は2000文字以内で入力してください', optional)
  imageUrl: string (url, message: '有効なURLを入力してください', optional)
  stock: number (int, min 0, default 0)

CreateProductOutputSchema: Product
```

**ビジネスルール**:
- 新規登録された商品のステータスは必ず `'draft'` になる（入力で status は受け付けない）
- stock 未指定時はデフォルト 0

**テスト要件**:
- 必須フィールドのバリデーション（name 空, price 負数）
- 任意フィールドのバリデーション（description 2001文字, imageUrl 不正形式）
- 境界値（name 200文字, description 2000文字, price 0, stock 0）
- 登録後のステータスが draft であること

### 商品更新

**エンドポイント**: `PUT /api/admin/products/[id]`
**認可**: admin ロール必須

```
UpdateProductInputSchema:
  id: string (uuid)
  name: string (min 1, max 200, optional)
  price: number (int, min 0, optional)
  description: string (max 2000, optional)
  imageUrl: string (url, optional)
  stock: number (int, min 0, optional)
  status: ProductStatus (optional)
```

**注意**: status フィールドを含めることで、一覧画面からのインラインステータス変更も updateProduct で処理する。

```
UpdateProductOutputSchema: Product
```

**ビジネスルール**:
- 部分更新: 送信されたフィールドのみ更新、他は維持
- 存在しない商品 ID → NotFoundError

**テスト要件**:
- 部分更新（price のみ変更で他フィールド維持）
- ステータス変更（status のみ送信）
- 存在しない ID で NotFoundError
- バリデーション（name 空, price 負数）

### 商品削除

**エンドポイント**: `DELETE /api/admin/products/[id]`
**認可**: admin ロール必須

```
DeleteProductInputSchema:
  id: string (uuid)

DeleteProductOutputSchema:
  success: literal(true)
```

**テスト要件**:
- 正常削除（success: true が返り、以降 findById で null）
- 存在しない ID で NotFoundError

---

## 既存 API Route の変更

### `/api/catalog/products/route.ts`

- **GET**: 維持（変更なし）
- **POST**: 削除（product ドメインの `/api/admin/products` に移行）

### `/api/catalog/products/[id]/route.ts`

- **GET**: 維持（変更なし）
- **PUT**: 削除（product ドメインの `/api/admin/products/[id]` に移行）
- **DELETE**: 削除（product ドメインの `/api/admin/products/[id]` に移行）

---

## 新規 API Route

### `/api/admin/products/route.ts`

| メソッド | ユースケース      | 認可   | ステータスコード |
|----------|-------------------|--------|------------------|
| GET      | listProducts      | admin  | 200              |
| POST     | createProduct     | admin  | 201              |

### `/api/admin/products/[id]/route.ts`

| メソッド | ユースケース      | 認可   | ステータスコード |
|----------|-------------------|--------|------------------|
| GET      | getProduct        | admin  | 200              |
| PUT      | updateProduct     | admin  | 200              |
| DELETE   | deleteProduct     | admin  | 200              |
