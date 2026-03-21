# リサーチ: 注文機能 (003-order-management)

## Barrel Exports 照合

| UI 要件 | 該当コンポーネント | Description 一致箇所 |
|---------|-------------------|---------------------|
| 注文ステータス表示 | StatusBadge + orderStatusLabels + orderStatusColors | 「汎用ステータス表示」「注文ステータス → 日本語ラベル」「注文ステータス → Tailwind カラークラス」 |
| ページネーション（注文一覧・管理者一覧） | Pagination | 「全N件中 M〜L件を表示」テキストと前へ/次へボタン」 |
| 価格表示（小計・消費税・合計） | formatPrice | 「価格を円表示にフォーマットする（例: 1000 → '¥1,000'）」 |
| 注文日時表示 | formatDateTime / formatDate | 「日時を YYYY/MM/DD HH:mm 形式にフォーマット」「日付のみをフォーマット」 |
| ローディング・エラー・空状態 | DataView | 「データ取得状態に応じてローディング・エラー・空・データ表示を切り替える」 |
| 空の注文履歴表示 | Empty | 「空状態表示コンポーネント。actionLabel・onAction でアクションボタン表示」 |
| アクセス拒否画面 | Forbidden | 「権限不足表示コンポーネント。認可失敗時に表示」 |
| ボタン（注文確定・注文手続きへ） | Button | 「汎用ボタンコンポーネント。variant で外観切替」 |
| 一覧→詳細の戻るボタン | BackButton | 「戻るボタンコンポーネント。詳細ページから一覧への戻り導線」 |
| エラーバナー（在庫不足等） | AlertBanner | 「エラー/成功バリアントのバナー」 |
| ステータス絞り込み | Select | 「セレクトフィールド。options 配列でプルダウン生成」 |
| ステータス変更確認 | ConfirmDialog | 「確認ダイアログコンポーネント。danger/default バリアント対応」 |
| データ取得フック | useFetch | 「データ取得カスタムフック。page.tsx 専用」 |
| フォーム送信フック | useFormSubmit | 「フォーム送信カスタムフック。ダブルサブミット防止」 |
| 購入者レイアウト | BuyerLayout | 「購入者用レイアウトコンポーネント。セッション管理・カートアイコン数連携を自動処理」 |
| 管理者レイアウト | AdminLayout | 「管理者用レイアウトコンポーネント。セッションチェック・ロールベースアクセス制御を自動処理」 |
| 日付デシリアライズ | deserializeDates | 「API レスポンスの createdAt/updatedAt 文字列を Date オブジェクトに変換」 |
| カート更新イベント | emitCartUpdated | 「カート更新イベントを発火する。カート操作後に呼ぶ」 |
| 画像プレースホルダー | 該当なし | — （注文明細に画像表示は不要） |
| 検索バー | 該当なし | — （注文にはキーワード検索不要、ステータスフィルタはSelectで対応） |

## Decision 1: OrderSchema の金額フィールド更新

**Decision**: OrderSchema の `totalAmount` フィールドを `subtotal`（税抜小計）、`tax`（消費税）、`total`（税込合計）の3フィールドに置き換える。

**Rationale**: spec.md FR-004/FR-005 で「カートの税抜小計を基に消費税（10%、端数切り捨て）と合計金額を算出し、注文エンティティに小計・消費税・合計金額の3つを記録する」と定義されている。現在の `totalAmount` 単一フィールドでは仕様を満たせない。

**Alternatives considered**:
- `totalAmount` を `total` に改名し `subtotal`/`tax` を追加 → totalAmount は既存コードで参照されているため、全3フィールドを新規に定義する方が整合性が高い

## Decision 2: ステータス遷移のステートマシンパターン

**Decision**: `ValidStatusTransitions` マップと `validateStatusTransition` 関数をドメイン API 層で実装し、ステートマシンパターンで遷移を厳密に管理する。既存の `ValidStatusTransitions` 定義（contracts）を活用し、ドメイン層で `InvalidStatusTransitionError` をスローする。

**Rationale**: ユーザー指示「ステータス遷移はステートマシンパターンで厳密に管理する」。既存 contracts に `ValidStatusTransitions` マップが定義済みであり、これを活用することで型安全かつテスト容易なステートマシンを実現できる。

**Implementation approach**:
- `ValidStatusTransitions` マップは contracts に既存（変更不要）
- ドメイン API に `validateStatusTransition(current, target)` ヘルパーを実装
- 不正遷移時は `InvalidStatusTransitionError` をスロー（ドメインスタブに既存）
- 遷移可否判定を一箇所に集約することで、テストと保守が容易になる

## Decision 3: チェックアウトフロー

**Decision**: チェックアウト画面（`/checkout`）→注文作成（POST `/api/orders` with `confirmed: true`）→注文完了画面（`/checkout/complete?orderId=xxx`）のフローを実装する。

**Rationale**:
- 既存 `CreateOrderInputSchema` は `confirmed: z.literal(true)` を要求しており、UI 確認画面通過の証跡として機能する
- 既存の POST `/api/orders` エンドポイントをそのまま活用可能
- 注文完了画面はチェックアウトフロー専用（spec 前提条件）なので `/checkout/complete` に配置

**Flow**:
1. カート画面 `/cart` → 「注文手続きへ」→ `/checkout`
2. チェックアウト画面 `/checkout` → カート内容表示 + 金額確認 → 「注文を確定」
3. POST `/api/orders` → 注文作成 + カートクリア
4. 注文完了画面 `/checkout/complete?orderId=xxx` → 注文ID + お礼メッセージ

## Decision 4: 注文完了ページの新規作成

**Decision**: `src/app/(buyer)/checkout/complete/page.tsx` を新規作成する。クエリパラメータ `orderId` で注文IDを受け取り表示する。

**Rationale**: spec.md AC-3 で「注文完了画面（チェックアウトフロー専用）に遷移し、注文IDとお礼メッセージを表示する」と定義されている。注文詳細画面とは別の専用画面。

## Decision 5: 購入者の注文一覧でのID表示

**Decision**: 注文IDの先頭8桁を表示する（`order.id.slice(0, 8)`）。UUID の先頭8文字で視覚的に区別可能。

**Rationale**: spec.md FR-008 で「注文ID先頭8桁」と明記。UUIDは36文字と長いため、一覧表示では先頭8桁で省略する。

## Decision 6: アクセス制御パターン

**Decision**: 既存の `BuyerLayout`/`AdminLayout` コンポーネントが認証・認可を自動処理する。未ログインユーザーのリダイレクトとロール制御は layout レベルで処理され、API 層では `authorize()` で二重防御する。

**Rationale**: architecture.md の Auth Matrix で各ページの認証要件が定義済み。BuyerLayout は buyer ロール要求、AdminLayout は admin ロール要求を自動処理する。

## Decision 7: 管理者注文管理 UI パターン

**Decision**: 管理者の注文管理では、一覧画面にステータス `Select` フィルタを配置し、詳細画面でステータス更新（次の有効な遷移先のみ選択可能）を `ConfirmDialog` 付きで実装する。

**Rationale**: spec.md US3 AC-2 で「ステータスで絞り込める」、AC-3〜9 でステータス遷移ルールが定義されている。`Select` コンポーネントで絞り込み、`ConfirmDialog` でステータス変更確認を行うことで、誤操作を防止する。

## Decision 8: 「実装不要」検証

**検証対象**: 「BuyerLayout/AdminLayout が認証リダイレクトを処理する」

architecture.md Auth Matrix で確認:
- `(buyer)/checkout/page.tsx` → Auth: buyer, Redirect: /login
- `(buyer)/orders/page.tsx` → Auth: buyer, Redirect: /login
- `(buyer)/orders/[id]/page.tsx` → Auth: buyer, Redirect: /login
- `admin/orders/page.tsx` → Auth: admin, Redirect: /admin/login
- `admin/orders/[id]/page.tsx` → Auth: admin, Redirect: /admin/login

**結果**: 認証リダイレクトは BuyerLayout/AdminLayout で自動処理済み。ただし、US4 の E2E テストで動作確認が必要。「ログイン後に元のページに復帰」はレイアウトの callbackUrl 処理に依存するため、E2E で検証する。
