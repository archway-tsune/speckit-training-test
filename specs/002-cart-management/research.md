# リサーチ: カート管理 (002-cart-management)

## Barrel Exports 照合

| UI 要件 | 該当コンポーネント | Description 一致箇所 |
|---------|-------------------|---------------------|
| カートに追加ボタン（無効化制御） | Button | 汎用ボタンコンポーネント。variant で外観切替 |
| 成功フィードバック（トースト通知） | ToastProvider + useToast | トースト通知。success/error/info バリアント対応 |
| 削除確認ダイアログ | ConfirmDialog | 確認ダイアログ。ドメイン UI で window.confirm の代わりに使用 |
| 商品画像表示 | ImagePlaceholder | 画像プレースホルダー。src 未設定時に SVG アイコン表示 |
| 数量セレクター（±ステッパー） | QuantitySelector | 数量セレクター。±ステッパーで数量増減。min/max バリデーション付き |
| 価格フォーマット（円表示） | formatPrice | 価格を円表示にフォーマット（例: 1000 → '¥1,000'） |
| 空カート状態表示 | Empty | 空状態表示。actionLabel・onAction でアクションボタン表示 |
| ローディング表示 | Loading | ローディング表示コンポーネント |
| エラー表示 | Error | エラー表示コンポーネント |
| データ取得状態切替 | DataView | データ取得状態に応じた表示切替ラッパー |
| カートデータ取得 | useFetch | データ取得カスタムフック。page.tsx 専用 |
| フォーム送信（二重防止） | useFormSubmit | フォーム送信カスタムフック。ダブルサブミット防止 |
| カートアイコン件数更新 | emitCartUpdated | カート更新イベント発火。BuyerLayout のカートアイコン数更新 |
| 商品一覧への導線 | Empty (onAction) | actionLabel・onAction でアクションボタン表示 |
| ヘッダーカートアイコン | Header (cart-count testid) | ヘッダー。カート数表示 |
| 戻るボタン | BackButton | 戻るボタン。詳細ページから一覧への戻り導線 |

全 UI 要件に該当する共通コンポーネントが存在する。独自実装は不要。

## RQ-1: 消費税計算フィールドの追加

**Decision**: `CartSchema` に `tax`（消費税）と `total`（総合計）フィールドを追加する。

**Rationale**: spec FR-010 で「商品合計・消費税（10%、端数切り捨て）・総合計を表示」が要求されている。現在の `CartSchema` には `subtotal`（商品合計）のみで `tax`・`total` がない。計算はサーバーサイド（ユースケース or リポジトリ）で行い、クライアントには計算済みの値を返す。

**Alternatives considered**:
- クライアントサイドで計算 → サーバーとの不整合リスク。却下
- 別の税計算エンドポイント → 過剰設計。却下

## RQ-2: CartItem への stock フィールド追加

**Decision**: `CartItemSchema` に `stock: z.number().int().min(0)` を追加する。

**Rationale**: spec FR-013 で「在庫数を超える数量への変更を拒否」が要求されている。QuantitySelector の `max` prop に在庫数を渡すため、CartItem にその商品の現在の在庫数が必要。サーバーサイドでもバリデーションするが、UI 側でも上限を制御することでユーザビリティ向上。

**Alternatives considered**:
- サーバーサイドバリデーションのみ → エラーレスポンス後に制御。UX が劣る。却下
- 別 API で在庫取得 → 不要な API コール。却下

## RQ-3: 数量バリデーション上限 (max=99)

**Decision**: `UpdateCartItemInputSchema` の `quantity` に `.max(99, '数量は99以下で指定してください')` を追加する。`AddToCartInputSchema` の `quantity` は追加分（デフォルト1）のため max 不要。合計数量の99上限チェックはユースケース内で実施。

**Rationale**: spec FR-012 で「数量を1〜99の範囲で変更」が要求。update は「この値に設定」なので入力スキーマで max(99)。add は「追加分」のため、合計が99を超えないかのチェックはビジネスロジックで行う。

## RQ-4: ProductFetcher への stock 追加

**Decision**: `ProductFetcher` インターフェースの `findById` 返却型に `stock: number` を追加する。

**Rationale**: カート追加・数量変更時に在庫数チェックが必要（FR-003, FR-013）。現在の ProductFetcher は `id, name, price, imageUrl` のみで stock がない。

## RQ-5: カートページの実装パターン

**Decision**: 既存の `src/app/(buyer)/cart/page.tsx`（スキャフォールド済み）を `useFetch` + `DataView` + コールバック注入パターンで実装する。

**Rationale**: architecture.md の Pages セクションで「useFetch+DataView+useFormSubmit パターン」と記載済み。数量変更・削除は PUT/DELETE API コールで、page.tsx がコールバック関数を CartView に注入する。Auth Matrix で buyer 認証必須。

## RQ-6: 商品詳細ページのカート追加拡張

**Decision**: 既存の `src/app/(buyer)/catalog/[id]/page.tsx` の `handleAddToCart` に以下を追加: (1) 成功時トースト通知 (useToast)、(2) emitCartUpdated() 呼出、(3) エラーハンドリング（在庫不足メッセージ）。ボタンの二重送信防止は useFormSubmit の isSubmitting で制御。

**Rationale**: spec FR-005（二重送信防止）、FR-006（成功フィードバック）、FR-007（カートアイコン更新）が要求。現在の実装は fetch + 401 リダイレクトのみで、これらが未実装。

## RQ-7: 未ログイン時のリダイレクトフロー

**Decision**: 既存の BuyerLayout + middleware パターンを活用する。カートページ（/cart）は Auth Matrix で buyer 認証必須であり、middleware が `/login?callbackUrl=/cart` にリダイレクトする。商品詳細からのカート追加は API が 401 を返すため、page.tsx で `/login?callbackUrl=/catalog/[id]` にリダイレクトする。

**Rationale**: spec FR-008 で「未ログイン時にログインページにリダイレクト、ログイン後に元ページに戻る」が要求。foundation の `validateCallbackUrl` がリダイレクト先の安全性を保証。

## RQ-8: カート永続化（インメモリ）

**Decision**: 既存の `src/infrastructure/repositories/cart.ts` をそのまま使用する。`createStore` によるインメモリ永続化が実装済みで、HMR 対応済み。

**Rationale**: spec 前提条件で「カートの永続化はインメモリとし、DB永続化は将来フェーズ」と明記。既存のインフラ層がこの要件を完全に満たす。追加実装不要。

**検証**: `src/infrastructure/repositories/cart.ts` を確認済み。`createStore<Cart>('carts')` で globalThis 保持、`findByUserId/create/addItem/updateItemQuantity/removeItem` 全メソッド実装済み。AC 充足。

## RQ-9: nav.ts エントリ追加

**Decision**: `src/app/(buyer)/nav.ts` の `buyerNavLinks` に `{ href: '/cart', label: 'カート' }` を追加する。

**Rationale**: architecture.md の Pages で `(buyer)/cart/page.tsx` が存在し、Domain UI Mapping で `/cart` が CartView に対応。scaffold:lint がナビエントリの欠落を検出するため必須。

## RQ-10: テストリセットへのカートストア追加

**Decision**: `src/infrastructure/repositories/reset.ts` の `resetAllStores` にカートストアのリセットが含まれていることを確認する。既に `resetCartStore` が `cart.ts` にエクスポート済みのため、reset.ts から呼ばれていれば追加不要。

**Rationale**: E2E テストで `POST /api/test/reset` を呼び出す際、カートストアもリセットされる必要がある。
