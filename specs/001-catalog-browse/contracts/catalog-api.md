# API 契約: カタログ閲覧機能

## エンドポイント一覧

本機能で使用するエンドポイントはすべて既存。新規エンドポイントの追加は不要。

### GET /api/catalog/products

商品一覧を取得する。認証不要（public）。

**クエリパラメータ**:

| パラメータ | 型 | 必須 | デフォルト | 説明 |
|-----------|-----|------|----------|------|
| page | number | ❌ | 1 | ページ番号（1始まり） |
| limit | number | ❌ | 12 | 1ページあたりの件数（変更: 20→12） |
| status | string | ❌ | — | ステータスフィルタ（未認証時は自動的に published） |
| keyword | string | ❌ | — | **新規追加**: 検索キーワード（商品名・説明文の部分一致） |

**レスポンス（200）**:
```json
{
  "success": true,
  "data": {
    "products": [
      {
        "id": "uuid",
        "name": "商品名",
        "price": 4980,
        "description": "説明文",
        "imageUrl": "https://picsum.photos/seed/xxx/400/400",
        "stock": 10,
        "status": "published",
        "createdAt": "2024-01-01T00:00:00.000Z",
        "updatedAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 12,
      "total": 15,
      "totalPages": 2
    }
  }
}
```

### GET /api/catalog/products/:id

商品詳細を取得する。認証不要（public）。

**パスパラメータ**:

| パラメータ | 型 | 必須 | 説明 |
|-----------|-----|------|------|
| id | string (UUID) | ✅ | 商品ID |

**レスポンス（200）**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "商品名",
    "price": 4980,
    "description": "説明文",
    "imageUrl": "https://picsum.photos/seed/xxx/400/400",
    "stock": 10,
    "status": "published",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**レスポンス（404）**: 商品が見つからない場合

### POST /api/cart/items（スコープ外参照）

カートに商品を追加する。本機能ではボタン押下時にリクエストを送信するのみ。バックエンドは既存スタブ（501 応答）。

**リクエストボディ**:
```json
{
  "productId": "uuid",
  "quantity": 1
}
```
