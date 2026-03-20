# リサーチ: カタログ閲覧機能

## Barrel Exports 照合

| UI 要件 | 該当コンポーネント | Description 一致箇所 |
|---------|-------------------|---------------------|
| 商品カード表示（画像・名前・価格） | ProductCard | 「商品カードコンポーネント。商品一覧（ProductList）でカード形式表示に使用。linkHref で詳細ページへ遷移」 |
| 商品画像プレースホルダー | ImagePlaceholder | 「画像プレースホルダーコンポーネント。src 未設定時に SVG アイコンを表示。ProductCard・商品詳細で使用」 |
| ページネーション | Pagination | 「ページネーションコンポーネント。『全N件中 M〜L件を表示』テキストと前へ/次へボタン」 |
| 戻るボタン | BackButton | 「戻るボタンコンポーネント。詳細ページから一覧への戻り導線に使用」 |
| 検索バー | SearchBar | 「検索バーコンポーネント。Enter キーで検索実行・クリアボタン付き。商品一覧等のフィルタリングに使用」 |
| 在庫切れバッジ | StatusBadge | 「汎用ステータス表示。overlay（親要素右上に配置されるピル型バッジ）variant を提供。statusColors・statusLabels を渡して任意のステータス（在庫状態等）に対応」 |
| カートに追加ボタン | Button | 「汎用ボタンコンポーネント。variant（primary/secondary/danger/ghost）で外観切替」 |
| データ取得ラッパー | DataView | 「データ取得状態に応じてローディング・エラー・空・データ表示を切り替える汎用ラッパー」 |
| データ取得フック | useFetch | 「データ取得カスタムフック。{ data, error, isLoading } を返す。page.tsx 専用」 |
| 空状態表示 | Empty | 「空状態表示コンポーネント。DataView 内部で自動使用」 |
| 価格フォーマット | formatPrice | 「価格を円表示にフォーマットする（例: 1000 → '¥1,000'、0 → '無料'）」 |
| 数量セレクター | QuantitySelector | 「数量セレクターコンポーネント。±ステッパーで数量増減。カート操作で使用」 |
| ローディング表示 | Loading | 「ローディング表示コンポーネント。DataView 内部で自動使用」 |
| エラー表示 | Error | 「エラー表示コンポーネント。DataView 内部で自動使用」 |

## リサーチ項目

### R1: Product エンティティへの stock フィールド追加

**Decision**: `src/contracts/catalog.ts` の `ProductSchema` に `stock: z.number().int().min(0)` フィールドを追加する。

**Rationale**: 仕様 FR-004, FR-007, FR-008, FR-009 が在庫数を要求している。既存 Product エンティティには stock フィールドが存在しない。contracts は変更許可対象。

**Alternatives considered**:
- 別の在庫管理エンティティを作る → 過剰設計。Product に直接持たせるのが最もシンプル
- status に "out_of_stock" を追加する → 在庫「数」の表示要件を満たせない

**影響範囲**: `ProductSchema`, `CreateProductInputSchema`, `UpdateProductInputSchema`, リポジトリ実装, シードデータ

### R2: GetProductsInput への keyword フィールド追加

**Decision**: `src/contracts/catalog.ts` の `GetProductsInputSchema` に `keyword: z.string().optional()` フィールドを追加する。

**Rationale**: 仕様 FR-012 がキーワード検索を要求している。既存の `GetProductsInputSchema` には検索パラメータがない。

**Alternatives considered**:
- 別の検索エンドポイントを作る → 既存の GET /api/catalog/products にクエリパラメータ追加で十分

**影響範囲**: `GetProductsInputSchema`, API Route（searchParams 追加）, リポジトリ（findAll に keyword 追加）, ドメインロジック

### R3: ProductRepository への keyword 検索対応

**Decision**: `ProductRepository.findAll` の params に `keyword?: string` を追加する。`count` メソッドにも同様に追加。

**Rationale**: R2 の keyword をリポジトリ層まで透過させる必要がある。

**Alternatives considered**:
- 別の searchByKeyword メソッド → findAll の既存パターン（params オブジェクト拡張）と整合性が取れない

### R4: limit デフォルト値の変更

**Decision**: `GetProductsInputSchema` の `limit` のデフォルト値を `20` から `12` に変更する。

**Rationale**: 仕様 FR-002 が「1ページあたり12件」を要求。デフォルトを 12 にすることで購入者向け一覧と仕様が一致する。管理者向けは別機能でオーバーライド可能。

**Alternatives considered**:
- デフォルト 20 のまま API 呼び出し側で 12 を指定 → 仕様の意図がコードに反映されず、呼び忘れリスクあり

### R5: シードデータの拡充

**Decision**: `src/infrastructure/repositories/product.ts` の PRODUCTS を 15 件以上に拡充する。ユーザー指定通り Lorem Picsum の URL を使用し、在庫切れ商品（stock: 0）や画像未設定商品を含める。

**Rationale**: ユーザー入力「ページングの確認ができるように十分な数のテストデータを用意する」および仕様 US1-AC2（15件でページネーション確認）に対応。

**構成**:
- published 商品: 15件以上（ページネーション確認用）
- stock: 0 の商品: 2件以上（在庫切れ表示確認用）
- imageUrl 未設定（undefined）: 1件以上（プレースホルダー確認用）
- draft 商品: 1件（購入者非表示の確認用）
- 商品画像: `https://picsum.photos/seed/<keyword>/400/400` 形式

### R6: 認証不要アクセス

**Decision**: 既存 API Route の GET ハンドラーは認証不要（`getServerSession()` が null でも `createGuestSession()` でフォールバック）で実装済み。追加変更不要。

**Rationale**: `src/app/api/catalog/products/route.ts` の GET ハンドラーが既にゲストセッション対応。Auth Matrix でも `/catalog/*` は public。ドメインロジック内で `session.role === 'buyer'` チェックにより published のみフィルタする既存パターン（サンプル参照）を踏襲する。

**検証**: API Route の GET ハンドラー、Auth Matrix ともに public 確認済。

### R7: カートに追加ボタンの振る舞い

**Decision**: ProductDetail コンポーネント内で「カートに追加」ボタンを配置する。ボタン押下で `POST /api/cart/items` にリクエストを送信する。カート機能自体のバックエンド実装は本スコープ外（既存スタブが 501 を返す）。

**Rationale**: 仕様 FR-016 に従い、ボタン配置とリクエスト送信のみ担当。カートドメインのスタブが NotImplementedError を返すが、UI 側ではエラーハンドリングでトースト通知する。

### R8: ドメイン UI コンポーネント構成

**Decision**: `src/domains/catalog/ui/index.tsx` のスタブ（ProductList, ProductDetail）を本番実装に置換する。

**Rationale**: architecture.md の Domain UI Mapping で ProductList → `/catalog`, ProductDetail → `/catalog/[id]` が定義済み。page.tsx は既にこれらをインポートしている。

### R9: API Route の変更

**Decision**: `src/app/api/catalog/products/route.ts` の GET ハンドラーに `keyword` クエリパラメータ対応を追加する。`limit` のデフォルト値は contracts 側で 12 に変更されるため、API Route 側の明示的なデフォルト値 `'20'` も `'12'` に変更する。

**Rationale**: FR-012 の検索機能を既存エンドポイントで提供するため。

### R10: nav.ts へのエントリ追加

**Decision**: `src/app/(buyer)/nav.ts` の `buyerNavLinks` に `{ href: '/catalog', label: '商品一覧' }` を追加する。

**Rationale**: 憲章の開発ワークフロー「実装完了後に nav.ts へのエントリ追加で段階的に機能公開する」に従う。
