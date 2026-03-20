# 契約変更: cart.ts (src/contracts/cart.ts)

## 変更概要

既存の `src/contracts/cart.ts` に対する差分変更。新規ファイルは不要。

---

## 変更 1: CartItemSchema に stock フィールド追加

**対象**: `CartItemSchema`
**理由**: FR-013（在庫数を超える数量変更の拒否）、QuantitySelector の max prop に在庫数を渡すため

```typescript
// Before
export const CartItemSchema = z.object({
  productId: z.string().uuid(),
  productName: z.string(),
  price: z.number().int().min(0),
  imageUrl: z.string().url().optional(),
  quantity: z.number().int().min(1),
  addedAt: z.coerce.date(),
});

// After
export const CartItemSchema = z.object({
  productId: z.string().uuid(),
  productName: z.string(),
  price: z.number().int().min(0),
  imageUrl: z.string().url().optional(),
  stock: z.number().int().min(0),           // ← 追加
  quantity: z.number().int().min(1),
  addedAt: z.coerce.date(),
});
```

---

## 変更 2: CartSchema に tax・total フィールド追加

**対象**: `CartSchema`
**理由**: FR-010（商品合計・消費税・総合計の表示）

```typescript
// Before
export const CartSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  items: z.array(CartItemSchema),
  subtotal: z.number().int().min(0),
  itemCount: z.number().int().min(0),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

// After
export const CartSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  items: z.array(CartItemSchema),
  subtotal: z.number().int().min(0),
  tax: z.number().int().min(0),             // ← 追加: 消費税（10%、端数切り捨て）
  total: z.number().int().min(0),           // ← 追加: 総合計（subtotal + tax）
  itemCount: z.number().int().min(0),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
```

---

## 変更 3: UpdateCartItemInputSchema に max(99) 追加

**対象**: `UpdateCartItemInputSchema`
**理由**: FR-012（数量を1〜99の範囲で変更）

```typescript
// Before
export const UpdateCartItemInputSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1, '数量は1以上で指定してください'),
});

// After
export const UpdateCartItemInputSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1, '数量は1以上で指定してください').max(99, '数量は99以下で指定してください'),
});
```

---

## 変更 4: ProductFetcher に stock 追加

**対象**: `ProductFetcher` インターフェース
**理由**: RQ-4（カート追加・数量変更時の在庫チェック）

```typescript
// Before
export interface ProductFetcher {
  findById(productId: string): Promise<{
    id: string;
    name: string;
    price: number;
    imageUrl?: string;
  } | null>;
}

// After
export interface ProductFetcher {
  findById(productId: string): Promise<{
    id: string;
    name: string;
    price: number;
    imageUrl?: string;
    stock: number;           // ← 追加
  } | null>;
}
```

---

## 変更なし（確認済み）

以下のスキーマは変更不要:

- **GetCartInputSchema**: 入力なし（セッションから特定）。変更なし
- **GetCartOutputSchema**: `CartSchema` を参照。CartSchema の変更が自動反映
- **AddToCartInputSchema**: quantity の max は不要（追加分。合計チェックはユースケース内）
- **AddToCartOutputSchema**: CartSchema 参照。自動反映
- **RemoveFromCartInputSchema**: productId のみ。変更なし
- **RemoveFromCartOutputSchema**: CartSchema 参照。自動反映
- **CartRepository**: インターフェース変更なし（addItem の item 型は Omit<CartItem, 'addedAt'> のため stock が自動追加）

## API エンドポイント一覧（変更なし）

既存のエンドポイントで全操作をカバー:

| メソッド | エンドポイント | ユースケース | 認証 |
|---------|-------------|-----------|------|
| GET | /api/cart | getCart | buyer |
| POST | /api/cart/items | addToCart | buyer |
| PUT | /api/cart/items/:productId | updateCartItem | buyer |
| DELETE | /api/cart/items/:productId | removeFromCart | buyer |

新規エンドポイント追加は不要。
