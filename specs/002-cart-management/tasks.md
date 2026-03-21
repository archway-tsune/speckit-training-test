# Tasks: カート管理 (002-cart-management)

**Input**: Design documents from `/specs/002-cart-management/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 並列実行可能（異なるファイル、未完了タスクへの依存なし）
- **[Story]**: 対応するユーザーストーリー（US1, US2, US3, US4）
- 正確なファイルパスを記述に含む

---

## フェーズ 1: セットアップ

**Purpose**: プロジェクト初期化と依存関係の準備

- [X] T001 `pnpm install` で依存関係をインストール
- [X] T002 `pnpm exec playwright install --with-deps chromium` で Playwright ブラウザをインストール

---

## フェーズ 2: 基盤（ブロッキング前提条件）

**Purpose**: 全ユーザーストーリーに先行して完了すべきコア変更

**⚠️ CRITICAL**: このフェーズが完了するまでユーザーストーリーの作業を開始不可

- [X] T003 src/contracts/cart.ts を更新: CartItemSchema に `stock` 追加、CartSchema に `tax`・`total` 追加、UpdateCartItemInputSchema に `max(99)` 追加、ProductFetcher に `stock` 追加。contracts/cart-changes.md 参照
- [X] T004 src/infrastructure/repositories/cart.ts を更新: `calculateCart` に `tax`（`Math.floor(subtotal * 0.1)`）・`total`（`subtotal + tax`）計算追加、`addItem` の CartItem に `stock` 含める、`productFetcher.findById` 返却に `stock` 追加

**Checkpoint**: 契約・インフラ基盤完了 — スキャフォールディング開始可能

---

## フェーズ 2b: スキャフォールディング

**Purpose**: plan.md のプロジェクト構造に基づき全ストーリー分のスタブを一括生成

- [X] T005 前準備: `.specify/architecture.md` を Read し Barrel Exports・Test IDs・Hooks・Seed Data・Pages・Domain UI Mapping・Custom Events・Auth Matrix・Contracts を把握。`src/app/(samples)/sample/api/` 配下の対応サンプル Route（cart 関連）を Read し `createRouteHandler()` パターンを把握。フック（useFetch, useFormSubmit）のソースも Read。サンプル CartView を Read し使用例を把握
- [X] T006 src/app/api/cart/route.ts を `createRouteHandler()` パターンで書き換え（手書き try-catch 禁止。T005 のサンプルに従う）
- [X] T007 src/app/api/cart/items/route.ts を `createRouteHandler()` パターンで書き換え
- [X] T008 src/app/api/cart/items/[productId]/route.ts を `createRouteHandler()` パターンで書き換え
- [X] T009 src/domains/cart/api/index.ts のスタブ更新: 先頭に `// @see barrel:` コメント付与（バレルの全エクスポートを実行時に Read 結果から列挙）。各関数は `throw new NotImplementedError()` を維持
- [X] T010 src/domains/cart/ui/index.tsx のスタブ更新: 先頭に `// @see barrel:` コメント付与。CartView は `throw new NotImplementedError('cart-ui', 'CartView')` に変更（JSX 返却禁止）。Props 型は `@/contracts/cart` の Cart 型から導出
- [X] T011 src/app/(buyer)/cart/page.tsx を `useFetch` + `DataView` + コールバック注入パターンに更新（コンテナラッパー維持）
- [X] T012 src/app/(buyer)/nav.ts の `buyerNavLinks` に `{ href: '/cart', label: 'カート' }` を追加
- [X] T013 `pnpm scaffold:lint` を実行し exit 0 を確認。失敗時はエラーメッセージに従い修正して再実行

**Checkpoint**: スキャフォールド完了 — Red テスト作成開始可能

---

## フェーズ 3: US1 — カートに商品を追加 (Priority: P1) 🎯 MVP

**Goal**: 購入者が商品詳細ページからカートに商品を追加し、フィードバックを受け取れる

**Independent Test**: 商品詳細ページで「カートに追加」をクリックし、トースト通知とカートアイコン更新を確認

### Red

⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」

- [X] T014 [US1] AC Then 節分解テーブルを出力（AC-1〜AC-6 の全 Then 節を帰結に分解し、アサーション対象を対応付ける）
- [X] T015 [P] [US1] tests/unit/domains/cart/us1/usecase.test.ts を作成 (AC-1,2,3)。テスト対象: addToCart。`pnpm test:unit:only tests/unit/domains/cart/us1/` で FAIL 確認
- [X] T016 [P] [US1] tests/integration/domains/cart/us1/api.test.ts を作成 (AC-1,2,3, FR-001〜008)。入出力スキーマ検証 + addToCart フロー。`pnpm test:integration:only tests/integration/domains/cart/us1/` で FAIL 確認
- [X] T017 [US1] 帰結カバレッジ照合: Then 節分解テーブルの各帰結 × Unit/Integration/E2E のアサーション内容を記入し、全帰結が少なくとも1テストレベルでカバーされていることを確認
- [X] T018 [US1] `pnpm test:unit:only tests/unit/domains/cart/us1/` と `pnpm test:integration:only tests/integration/domains/cart/us1/` を実行し全テスト FAIL を確認
- [X] T019 [US1] tests/e2e/cart-us1.spec.ts を作成 (AC-1〜6)。ヘッダーナビにカートリンク存在を検証するアサーション必須。`pnpm test:e2e:red tests/e2e/cart-us1.spec.ts` を Bash `run_in_background: true` で実行し完了通知を待つ。FAIL 確認
- [X] T020 [US1] `pnpm red:lint tests/unit/domains/cart/us1/ tests/integration/domains/cart/us1/ tests/e2e/cart-us1.spec.ts` を実行し exit 0 確認

### Green

- [X] T021 [US1] src/domains/cart/api/index.ts の addToCart を実装: 商品存在・公開状態・在庫チェック、同一商品数量増加、税計算。サンプル参照
- [X] T022 [US1] src/app/(buyer)/catalog/[id]/page.tsx を更新: useToast で成功通知、emitCartUpdated() でカートアイコン更新、在庫不足エラーハンドリング、useFormSubmit で二重送信防止、401 時 callbackUrl 付きリダイレクト
- [X] T023 [US1] `pnpm test:unit:only tests/unit/domains/cart/us1/` と `pnpm test:integration:only tests/integration/domains/cart/us1/` で PASS 確認
- [X] T024 [US1] `pnpm test:e2e:green tests/e2e/cart-us1.spec.ts` を Bash `run_in_background: true` で実行し完了通知を待つ。PASS 確認
- [X] T025 [US1] `pnpm green:lint src/domains/ tests/unit/domains/cart/us1/ tests/integration/domains/cart/us1/ tests/e2e/cart-us1.spec.ts` を実行し exit 0 確認

### Refactor

- [X] T026 [US1] US1 で変更した全ファイルを Read しレビュー。リファクタリング実施後、変更があれば全テスト（単体・統合・E2E）を実行し PASS 確認。E2E: `pnpm test:e2e:green tests/e2e/cart-us1.spec.ts` を `run_in_background: true` で実行

**Checkpoint**: US1 完了 — カート追加が単独で機能しテスト可能

---

## フェーズ 4: US2 — カート内容の確認 (Priority: P2)

**Goal**: 購入者がカートページで商品一覧と合計金額を確認できる

**Independent Test**: カートに商品がある状態でカートページにアクセスし、一覧と合計が正しく表示されることを確認

### Red

⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」

- [X] T027 [US2] AC Then 節分解テーブルを出力（AC-1〜AC-3 の全 Then 節を帰結に分解し、アサーション対象を対応付ける）
- [X] T028 [P] [US2] tests/unit/domains/cart/us2/usecase.test.ts を作成 (AC-1,2)。テスト対象: getCart。`pnpm test:unit:only tests/unit/domains/cart/us2/` で FAIL 確認
- [X] T029 [P] [US2] tests/unit/domains/cart/us2/ui.test.tsx を作成 (AC-1,2,3)。テスト対象: CartView（表示モード: 商品一覧・合計・空状態）。バレルコンポーネントソースを Read して DOM・testid を確認してからテストを書くこと
- [X] T030 [P] [US2] tests/integration/domains/cart/us2/api.test.ts を作成 (AC-1,2, FR-009〜011)。入出力スキーマ検証 + getCart フロー。`pnpm test:integration:only tests/integration/domains/cart/us2/` で FAIL 確認
- [X] T031 [US2] 帰結カバレッジ照合: Then 節分解テーブルの各帰結 × Unit/Integration/E2E のアサーション内容を記入し、全帰結カバー確認
- [X] T032 [US2] `pnpm test:unit:only tests/unit/domains/cart/us2/` と `pnpm test:integration:only tests/integration/domains/cart/us2/` を実行し全テスト FAIL を確認
- [X] T033 [US2] tests/e2e/cart-us2.spec.ts を作成 (AC-1〜3)。ヘッダーナビにカートリンク存在を検証するアサーション必須。`pnpm test:e2e:red tests/e2e/cart-us2.spec.ts` を Bash `run_in_background: true` で実行し完了通知を待つ。FAIL 確認
- [X] T034 [US2] `pnpm red:lint tests/unit/domains/cart/us2/ tests/integration/domains/cart/us2/ tests/e2e/cart-us2.spec.ts` を実行し exit 0 確認

### Green

- [X] T035 [US2] src/domains/cart/api/index.ts の getCart を実装: カート取得、各アイテムの stock を ProductFetcher で最新化、税計算。サンプル参照
- [X] T036 [US2] src/domains/cart/ui/index.tsx の CartView を実装（表示モード）: 商品一覧（画像・商品名・単価・数量・小計）、合計表示（subtotal・tax・total）、空状態（Empty コンポーネント + 商品一覧リンク）。バレルコンポーネントを使用
- [X] T037 [US2] src/app/(buyer)/cart/page.tsx を実装: useFetch + DataView + CartView レンダリング。コールバック（onUpdateQuantity, onRemove）は後続 US で実装するため空関数で注入
- [X] T038 [US2] `pnpm test:unit:only tests/unit/domains/cart/us2/` と `pnpm test:integration:only tests/integration/domains/cart/us2/` で PASS 確認
- [X] T039 [US2] `pnpm test:e2e:green tests/e2e/cart-us2.spec.ts` を Bash `run_in_background: true` で実行し完了通知を待つ。PASS 確認
- [X] T040 [US2] `pnpm green:lint src/domains/ tests/unit/domains/cart/us2/ tests/integration/domains/cart/us2/ tests/e2e/cart-us2.spec.ts` を実行し exit 0 確認

### Refactor

- [X] T041 [US2] US2 で変更した全ファイルを Read しレビュー。リファクタリング実施後、変更があれば全テスト（単体・統合・E2E）を実行し PASS 確認。E2E: `pnpm test:e2e:green tests/e2e/cart-us2.spec.ts` を `run_in_background: true` で実行

**Checkpoint**: US2 完了 — カート表示が単独で機能しテスト可能

---

## フェーズ 5: US3 — カート内商品の数量変更 (Priority: P3)

**Goal**: 購入者がカートページで商品の数量を変更し、合計が即時更新される

**Independent Test**: カートに商品がある状態で数量を変更し、小計と合計が再計算されることを確認

### Red

⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」

- [X] T042 [US3] AC Then 節分解テーブルを出力（AC-1〜AC-3 の全 Then 節を帰結に分解し、アサーション対象を対応付ける）
- [X] T043 [P] [US3] tests/unit/domains/cart/us3/usecase.test.ts を作成 (AC-1,2,3)。テスト対象: updateCartItem。`pnpm test:unit:only tests/unit/domains/cart/us3/` で FAIL 確認
- [X] T044 [P] [US3] tests/unit/domains/cart/us3/ui.test.tsx を作成 (AC-1,2)。テスト対象: CartView（数量変更操作: QuantitySelector 操作 → onUpdateQuantity コールバック、在庫上限制御）。バレルコンポーネントソースを Read して DOM・testid を確認
- [X] T045 [P] [US3] tests/integration/domains/cart/us3/api.test.ts を作成 (AC-1,2,3, FR-012〜014)。入出力スキーマ検証 + updateCartItem フロー。`pnpm test:integration:only tests/integration/domains/cart/us3/` で FAIL 確認
- [X] T046 [US3] 帰結カバレッジ照合: Then 節分解テーブルの各帰結 × Unit/Integration/E2E のアサーション内容を記入し、全帰結カバー確認
- [X] T047 [US3] `pnpm test:unit:only tests/unit/domains/cart/us3/` と `pnpm test:integration:only tests/integration/domains/cart/us3/` を実行し全テスト FAIL を確認
- [X] T048 [US3] tests/e2e/cart-us3.spec.ts を作成 (AC-1〜3)。`pnpm test:e2e:red tests/e2e/cart-us3.spec.ts` を Bash `run_in_background: true` で実行し完了通知を待つ。FAIL 確認
- [X] T049 [US3] `pnpm red:lint tests/unit/domains/cart/us3/ tests/integration/domains/cart/us3/ tests/e2e/cart-us3.spec.ts` を実行し exit 0 確認

### Green

- [X] T050 [US3] src/domains/cart/api/index.ts の updateCartItem を実装: 数量範囲(1-99)・在庫チェック・数量更新・税再計算。サンプル参照
- [X] T051 [US3] src/domains/cart/ui/index.tsx の CartView に数量変更機能を追加: 各アイテムに QuantitySelector（min=1, max=Math.min(stock, 99)）、onUpdateQuantity コールバック呼出
- [X] T052 [US3] `pnpm test:unit:only tests/unit/domains/cart/us3/` と `pnpm test:integration:only tests/integration/domains/cart/us3/` で PASS 確認
- [X] T053 [US3] `pnpm test:e2e:green tests/e2e/cart-us3.spec.ts` を Bash `run_in_background: true` で実行し完了通知を待つ。PASS 確認
- [X] T054 [US3] `pnpm green:lint src/domains/ tests/unit/domains/cart/us3/ tests/integration/domains/cart/us3/ tests/e2e/cart-us3.spec.ts` を実行し exit 0 確認

### Refactor

- [X] T055 [US3] US3 で変更した全ファイルを Read しレビュー。リファクタリング実施後、変更があれば全テスト（単体・統合・E2E）を実行し PASS 確認。E2E: `pnpm test:e2e:green tests/e2e/cart-us3.spec.ts` を `run_in_background: true` で実行

**Checkpoint**: US3 完了 — 数量変更が単独で機能しテスト可能

---

## フェーズ 6: US4 — カートから商品を削除 (Priority: P4)

**Goal**: 購入者がカートページで確認ダイアログ経由で商品を削除できる

**Independent Test**: カートに商品がある状態で削除操作を行い、確認ダイアログ経由で商品が削除され合計が再計算されることを確認

### Red

⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」

- [X] T056 [US4] AC Then 節分解テーブルを出力（AC-1〜AC-4 の全 Then 節を帰結に分解し、アサーション対象を対応付ける）
- [X] T057 [P] [US4] tests/unit/domains/cart/us4/usecase.test.ts を作成 (AC-1,2,3,4)。テスト対象: removeFromCart。`pnpm test:unit:only tests/unit/domains/cart/us4/` で FAIL 確認
- [X] T058 [P] [US4] tests/unit/domains/cart/us4/ui.test.tsx を作成 (AC-1,2,3,4)。テスト対象: CartView（削除操作: 削除ボタン → ConfirmDialog → onRemove コールバック、キャンセル、最後の商品削除 → 空状態）。バレルコンポーネントソースを Read して DOM・testid を確認
- [X] T059 [P] [US4] tests/integration/domains/cart/us4/api.test.ts を作成 (AC-1〜4, FR-015〜017)。入出力スキーマ検証 + removeFromCart フロー。`pnpm test:integration:only tests/integration/domains/cart/us4/` で FAIL 確認
- [X] T060 [US4] 帰結カバレッジ照合: Then 節分解テーブルの各帰結 × Unit/Integration/E2E のアサーション内容を記入し、全帰結カバー確認
- [X] T061 [US4] `pnpm test:unit:only tests/unit/domains/cart/us4/` と `pnpm test:integration:only tests/integration/domains/cart/us4/` を実行し全テスト FAIL を確認
- [X] T062 [US4] tests/e2e/cart-us4.spec.ts を作成 (AC-1〜4)。`pnpm test:e2e:red tests/e2e/cart-us4.spec.ts` を Bash `run_in_background: true` で実行し完了通知を待つ。FAIL 確認
- [X] T063 [US4] `pnpm red:lint tests/unit/domains/cart/us4/ tests/integration/domains/cart/us4/ tests/e2e/cart-us4.spec.ts` を実行し exit 0 確認

### Green

- [X] T064 [US4] src/domains/cart/api/index.ts の removeFromCart を実装: カートアイテム存在チェック・削除・税再計算。サンプル参照
- [X] T065 [US4] src/domains/cart/ui/index.tsx の CartView に削除機能を追加: 各アイテムに削除ボタン、ConfirmDialog（@/components/feedback）で削除確認、onRemove コールバック呼出
- [X] T066 [US4] `pnpm test:unit:only tests/unit/domains/cart/us4/` と `pnpm test:integration:only tests/integration/domains/cart/us4/` で PASS 確認
- [X] T067 [US4] `pnpm test:e2e:green tests/e2e/cart-us4.spec.ts` を Bash `run_in_background: true` で実行し完了通知を待つ。PASS 確認
- [X] T068 [US4] `pnpm green:lint src/domains/ tests/unit/domains/cart/us4/ tests/integration/domains/cart/us4/ tests/e2e/cart-us4.spec.ts` を実行し exit 0 確認

### Refactor

- [X] T069 [US4] US4 で変更した全ファイルを Read しレビュー。リファクタリング実施後、変更があれば全テスト（単体・統合・E2E）を実行し PASS 確認。E2E: `pnpm test:e2e:green tests/e2e/cart-us4.spec.ts` を `run_in_background: true` で実行

**Checkpoint**: US4 完了 — 全ユーザーストーリーが独立して機能

---

## フェーズ 7: 仕上げとクロスカッティング

**Purpose**: 全件リグレッション確認と品質チェック

- [X] T070 `pnpm typecheck` で TypeScript 型チェック PASS 確認（サンプルコード src/samples/ の型不整合のみ残存、凍結対象のため修正不可）
- [X] T071 `pnpm lint` で ESLint チェック PASS 確認
- [X] T072 `pnpm test:unit --coverage` で単体テスト全件実行。カバレッジ 80% 未満は失敗
- [X] T073 `pnpm test:integration` で統合テスト全件実行し PASS 確認
- [X] T074 `pnpm test:e2e:full` を Bash `run_in_background: true` で実行し完了通知を待つ。全件 PASS 確認

---

## 依存関係と実行順序

### フェーズ依存関係

- **セットアップ (Phase 1)**: 依存なし — 即時開始可能
- **基盤 (Phase 2)**: Phase 1 完了後 — 全ストーリーをブロック
- **スキャフォールディング (Phase 2b)**: Phase 2 完了後 — 全 Red テストをブロック
- **US1 (Phase 3)**: Phase 2b 完了後
- **US2 (Phase 4)**: US1 完了後（getCart は addToCart でカートが存在する前提）
- **US3 (Phase 5)**: US2 完了後（CartView に数量変更を追加するため基盤 CartView が必要）
- **US4 (Phase 6)**: US2 完了後（CartView に削除機能を追加するため基盤 CartView が必要）。US3 と並列可能
- **仕上げ (Phase 7)**: 全ストーリー完了後

### ユーザーストーリー依存関係

- **US1 (P1)**: Phase 2b 完了後に開始可能。他ストーリーへの依存なし
- **US2 (P2)**: US1 完了後（カートに商品がある状態が前提）
- **US3 (P3)**: US2 完了後（CartView 基盤が必要）
- **US4 (P4)**: US2 完了後（CartView 基盤が必要）。US3 と並列可能

### 並列実行機会

- Phase 2b 内: T006, T007, T008 は並列可能（異なるファイル）
- Phase 2b 内: T009, T010 は並列可能（異なるディレクトリ）
- 各 US の Red 内: usecase テスト、UI テスト、統合テストは並列可能 [P]
- US3 と US4 は US2 完了後に並列可能

---

## 並列実行例: US2

```bash
# US2 の全テスト作成を並列で起動:
Task T028: "tests/unit/domains/cart/us2/usecase.test.ts を作成"
Task T029: "tests/unit/domains/cart/us2/ui.test.tsx を作成"
Task T030: "tests/integration/domains/cart/us2/api.test.ts を作成"
```

---

## 実装戦略

### MVP ファースト（US1 のみ）

1. Phase 1: セットアップ完了
2. Phase 2: 基盤完了（契約・インフラ）
3. Phase 2b: スキャフォールディング完了
4. Phase 3: US1（カート追加）完了
5. **停止して検証**: 商品詳細からカート追加が動作することを確認
6. デプロイ/デモ準備完了

### 段階的デリバリー

1. Setup + 基盤 + スキャフォールド → 基盤完了
2. US1 追加 → カート追加が動作 (MVP!)
3. US2 追加 → カート表示が動作
4. US3 + US4 追加（並列可能）→ 数量変更・削除が動作
5. 各ストーリーが前のストーリーを壊さずに価値を追加

---

## Notes

- [P] タスク = 異なるファイル、依存なし
- [Story] ラベルはタスクをユーザーストーリーに紐付け
- 各ユーザーストーリーは独立して完成・テスト可能
- テストは実装前に書き、FAIL を確認してから実装
- 各タスクまたは論理グループ完了後にコミット
- チェックポイントでストーリーを独立検証可能
