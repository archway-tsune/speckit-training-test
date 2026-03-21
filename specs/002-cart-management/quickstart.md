# クイックスタート: カート管理 (002-cart-management)

## 統合シナリオ

### シナリオ 1: 商品をカートに追加

```
1. [商品詳細ページ] 「カートに追加」ボタンクリック
2. [page.tsx] POST /api/cart/items { productId, quantity: 1 }
3. [API Route] セッション検証 → addToCart ユースケース呼出
4. [addToCart] 商品存在・公開状態・在庫チェック → カートに追加 → Cart 返却
5. [page.tsx] 成功 → useToast で通知 + emitCartUpdated() でヘッダー更新
6. [BuyerLayout] cart-updated イベント受信 → GET /api/cart → カートアイコン件数更新
```

### シナリオ 2: カート内容確認

```
1. [カートページ] useFetch('GET /api/cart')
2. [API Route] セッション検証 → getCart ユースケース呼出
3. [getCart] カート取得 → 各アイテムの stock を ProductFetcher で最新化 → tax/total 計算 → Cart 返却
4. [CartView] items 一覧表示（画像・名前・単価・数量・小計）+ 合計表示（subtotal・tax・total）
```

### シナリオ 3: 数量変更

```
1. [CartView] QuantitySelector で数量変更
2. [page.tsx] PUT /api/cart/items/:productId { quantity }
3. [updateCartItem] 数量範囲(1-99)・在庫チェック → 数量更新 → Cart 返却
4. [CartView] 小計・合計が即時更新
```

### シナリオ 4: 商品削除

```
1. [CartView] 削除ボタンクリック → ConfirmDialog 表示
2. [ConfirmDialog] 「確認」クリック
3. [page.tsx] DELETE /api/cart/items/:productId
4. [removeFromCart] アイテム削除 → Cart 返却
5. [CartView] 削除後の cart を再レンダリング（最後の商品なら Empty 表示）
```

### シナリオ 5: 未ログイン時のカート追加

```
1. [商品詳細ページ] 「カートに追加」ボタンクリック
2. [API Route] セッション検証失敗 → 401 返却
3. [page.tsx] 401 検知 → router.push('/login?callbackUrl=/catalog/[id]')
4. [ログインページ] 認証成功 → callbackUrl へリダイレクト
5. [商品詳細ページ] 元のページに復帰
```

## 主要ファイルマッピング

| 機能要件 | 実装ファイル |
|---------|-----------|
| FR-001〜008 (カート追加) | `src/domains/cart/api/index.ts` (addToCart), `src/app/(buyer)/catalog/[id]/page.tsx` (UI) |
| FR-009〜011 (カート表示) | `src/domains/cart/api/index.ts` (getCart), `src/domains/cart/ui/index.tsx` (CartView) |
| FR-012〜014 (数量変更) | `src/domains/cart/api/index.ts` (updateCartItem), `src/domains/cart/ui/index.tsx` (CartView) |
| FR-015〜017 (商品削除) | `src/domains/cart/api/index.ts` (removeFromCart), `src/domains/cart/ui/index.tsx` (CartView) |
| FR-018 (永続化) | `src/infrastructure/repositories/cart.ts` (実装済み) |

## 依存関係

```
src/contracts/cart.ts          ← スキーマ変更（tax, total, stock, max(99)）
src/domains/cart/api/index.ts  ← ユースケース本実装（スタブ → 本番）
src/domains/cart/ui/index.tsx  ← CartView 本実装（スタブ → 本番）
src/app/(buyer)/cart/page.tsx  ← カートページ本実装（useFetch + DataView + コールバック）
src/app/(buyer)/catalog/[id]/page.tsx ← カート追加のフィードバック・エラー処理追加
src/app/(buyer)/nav.ts        ← カートリンク追加
src/infrastructure/repositories/cart.ts ← tax/total 計算・stock 追加
```
