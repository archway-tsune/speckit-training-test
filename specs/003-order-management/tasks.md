# タスク: 注文機能 (003-order-management)

**入力**: `specs/003-order-management/` の設計ドキュメント
**前提**: plan.md, spec.md, research.md, data-model.md, contracts/orders-api.md, quickstart.md

---

## フェーズ 1: セットアップ

**目的**: 依存関係の確認とプロジェクト準備

- [X] T001 `pnpm install` で依存関係をインストール
- [X] T002 `pnpm exec playwright install --with-deps chromium` で Playwright ブラウザをインストール

---

## フェーズ 2: 基盤（ブロッキング前提条件）

**目的**: ユーザーストーリー実装前に完了が必要な契約・インフラ変更

**⚠️ 重要**: このフェーズが完了するまでユーザーストーリーの作業を開始できない

- [X] T003 src/contracts/orders.ts の OrderSchema を更新: `totalAmount` を削除し `subtotal`, `tax`, `total` の3フィールドを追加。OrderRepository.create の型も自動追従。data-model.md 参照
- [X] T004 src/infrastructure/repositories/order.ts を OrderSchema の変更に合わせて更新: create メソッドで subtotal/tax/total を保持

**チェックポイント**: 契約・インフラ更新完了

---

## フェーズ 2b: スキャフォールディング

**目的**: plan.md のプロジェクト構造に基づき全 US 分のスタブを一括生成。Red テスト作成の前提条件

- [X] T005 前準備: `.specify/architecture.md` を Read し Barrel Exports・Test IDs・Hooks・Seed Data・Pages・Domain UI Mapping・Custom Events・Auth Matrix・Contracts を把握。`src/app/(samples)/sample/api/` のサンプル Route（orders 関連）を Read。`src/samples/domains/orders/` のサンプルドメイン UI を Read。フック（useFetch/useFormSubmit）のソースを Read し API を把握
- [X] T006 src/app/api/orders/route.ts を `createRouteHandler()` で書き換え（手書き try-catch 禁止）。前準備で読んだサンプルに従う
- [X] T007 src/app/api/orders/[id]/route.ts を `createRouteHandler()` で書き換え（手書き try-catch 禁止）
- [X] T008 src/domains/orders/api/index.ts のスタブを更新: 全ユースケース関数に `throw new NotImplementedError()`。先頭に `// @see barrel:` コメント付与（前準備で読んだバレルの全エクスポートをそのまま列挙）。OrderSchema 変更に伴い型を更新
- [X] T009 src/domains/orders/ui/index.tsx のスタブを更新: OrderList・OrderDetail に `throw new NotImplementedError()`（JSX 返却禁止）。先頭に `// @see barrel:` コメント付与。Props 型を contracts から導出
- [X] T010 src/app/(buyer)/checkout/page.tsx を更新: useFormSubmit パターン。カート内容表示 + 「注文を確定」ボタン。スタブ状態
- [X] T011 src/app/(buyer)/checkout/complete/page.tsx を新規作成: クエリパラメータ `orderId` で注文ID表示 + お礼メッセージ。スタブ状態
- [X] T012 src/app/(buyer)/orders/page.tsx を更新: useFetch + DataView + OrderList パターン。コンテナラッパー維持
- [X] T013 src/app/(buyer)/orders/[id]/page.tsx を更新: useFetch + DataView + OrderDetail パターン。コンテナラッパー維持
- [X] T014 src/app/admin/orders/page.tsx を更新: useFetch + DataView + Select フィルタ パターン。コンテナラッパー追加
- [X] T015 src/app/admin/orders/[id]/page.tsx を更新: useFetch + DataView + useFormSubmit パターン。ステータス更新 UI スタブ
- [X] T016 src/app/(buyer)/nav.ts に注文履歴リンク `{ href: '/orders', label: '注文履歴' }` を追加
- [X] T017 src/app/admin/nav.ts に注文管理リンク `{ href: '/admin/orders', label: '注文管理' }` を追加
- [X] T018 `pnpm scaffold:lint` を実行し exit 0 を確認。失敗時はエラーメッセージに従い修正して再実行

**チェックポイント**: スキャフォールディング完了。Red テスト作成可能

---

## フェーズ 3: ユーザーストーリー 1 — チェックアウトと注文確定 (P1) 🎯 MVP

**ゴール**: 購入者がカートから注文を確定し、注文完了画面で注文IDとお礼メッセージを確認できる

**独立テスト**: カートに商品追加 → チェックアウト → 注文確定 → 注文完了画面表示 → カート空を確認

### Red

⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」

- [X] T019 [US1] AC-1〜AC-5 の Then 節を分解し帰結テーブル（AC番号・Then節・帰結・アサーション対象の4列）を出力
- [X] T020 [P] [US1] tests/unit/domains/orders/us1/usecase.test.ts を作成 (AC-3, AC-4, AC-5, FR-004, FR-005, FR-007)。テスト対象: createOrder
- [X] T021 [P] [US1] tests/unit/domains/orders/us1/ui.test.tsx を作成 (AC-1, AC-2, AC-5)。テスト対象: CheckoutView（チェックアウト画面の注文内容表示・注文確定ボタン）。CartView の「注文手続きへ」ボタン表示/非表示
- [X] T022 [P] [US1] tests/integration/domains/orders/us1/api.test.ts を作成 (AC-3, FR-004, FR-005)。CreateOrderInputSchema/CreateOrderOutputSchema のスキーマ検証
- [X] T023 [US1] tests/e2e/orders-us1.spec.ts を作成 (AC-1〜AC-5)。ナビリンク検証含む
- [X] T024 [US1] 帰結カバレッジ照合: Then 節分解テーブルの各帰結に対応する expect() が Unit/Integration/E2E テストに存在するか照合。未カバーがあればテスト追記
- [X] T025 [P] [US1] pnpm test:unit:only tests/unit/domains/orders/us1/ を実行し FAIL 確認
- [X] T026 [P] [US1] pnpm test:integration:only tests/integration/domains/orders/us1/ を実行し FAIL 確認
- [X] T027 [US1] pnpm test:e2e:red tests/e2e/orders-us1.spec.ts を Bash の run_in_background: true で実行し完了通知を待つ。FAIL 確認
- [X] T028 [US1] pnpm red:lint tests/unit/domains/orders/us1/ tests/integration/domains/orders/us1/ tests/e2e/orders-us1.spec.ts を実行し exit 0 確認

### Green

- [X] T029 [US1] src/domains/orders/api/index.ts の createOrder を実装。カート取得→空チェック→税計算（Math.floor(subtotal*0.1)）→注文作成→カートクリア。サンプル参照
- [X] T030 [US1] src/domains/orders/ui/index.tsx は US1 では未使用（checkout は page.tsx 内実装）。必要に応じてスタブ維持
- [X] T031 [US1] src/app/(buyer)/checkout/page.tsx を実装: useFetch でカート取得、注文内容表示、「注文を確定」ボタンで POST /api/orders
- [X] T032 [US1] src/app/(buyer)/checkout/complete/page.tsx を実装: orderId クエリパラメータから注文ID表示 + お礼メッセージ
- [X] T033 [US1] src/app/(buyer)/cart/page.tsx に「注文手続きへ」ボタン追加（カート空なら非表示）。FR-001, FR-002
- [X] T034 [US1] pnpm test:unit:only tests/unit/domains/orders/us1/ で PASS 確認
- [X] T035 [US1] pnpm test:integration:only tests/integration/domains/orders/us1/ で PASS 確認
- [X] T036 [US1] pnpm test:e2e:green tests/e2e/orders-us1.spec.ts を Bash の run_in_background: true で実行し完了通知を待つ。PASS 確認
- [X] T037 [US1] pnpm green:lint src/domains/ tests/unit/domains/orders/us1/ tests/integration/domains/orders/us1/ tests/e2e/orders-us1.spec.ts を実行し exit 0 確認

### Refactor

- [X] T038 [US1] Green で変更した全ファイルを Read しレビュー。リファクタリング実施後、全テスト（単体・統合・E2E）PASS 確認。E2E: pnpm test:e2e:green tests/e2e/orders-us1.spec.ts を run_in_background: true で実行。コード変更なしの場合はテストスキップ

**チェックポイント**: US1 完了。チェックアウト→注文確定→完了画面が動作

---

## フェーズ 4: ユーザーストーリー 2 — 購入者の注文履歴・注文詳細閲覧 (P2)

**ゴール**: 購入者が自分の注文一覧を閲覧し、個別の注文詳細を確認できる

**独立テスト**: 注文作成後、/orders で一覧表示 → 注文クリックで詳細表示。他人の注文はアクセス不可

### Red

⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」

- [X] T039 [US2] AC-1〜AC-4 の Then 節を分解し帰結テーブルを出力
- [X] T040 [P] [US2] tests/unit/domains/orders/us2/usecase.test.ts を作成 (AC-1, AC-2, AC-4)。テスト対象: getOrders, getOrderById。buyer の自分の注文のみ・ページネーション・他人の注文拒否
- [X] T041 [P] [US2] tests/unit/domains/orders/us2/ui.test.tsx を作成 (AC-1, AC-3)。テスト対象: OrderList, OrderDetail。注文ID先頭8桁表示・ステータスバッジ・ページネーション・注文詳細情報表示
- [X] T042 [P] [US2] tests/integration/domains/orders/us2/api.test.ts を作成 (AC-1, AC-2)。GetOrdersInputSchema/GetOrdersOutputSchema/GetOrderByIdInputSchema のスキーマ検証
- [X] T043 [US2] tests/e2e/orders-us2.spec.ts を作成 (AC-1〜AC-4)。ナビリンク検証含む
- [X] T044 [US2] 帰結カバレッジ照合
- [X] T045 [P] [US2] pnpm test:unit:only tests/unit/domains/orders/us2/ を実行し FAIL 確認
- [X] T046 [P] [US2] pnpm test:integration:only tests/integration/domains/orders/us2/ を実行し FAIL 確認
- [X] T047 [US2] pnpm test:e2e:red tests/e2e/orders-us2.spec.ts を Bash の run_in_background: true で実行し完了通知を待つ。FAIL 確認
- [X] T048 [US2] pnpm red:lint tests/unit/domains/orders/us2/ tests/integration/domains/orders/us2/ tests/e2e/orders-us2.spec.ts を実行し exit 0 確認

### Green

- [X] T049 [US2] src/domains/orders/api/index.ts の getOrders を実装。buyer は自分の注文のみ。ページネーション付き。サンプル参照
- [X] T050 [US2] src/domains/orders/api/index.ts の getOrderById を実装。buyer は自分の注文のみ。他人の注文は NotFoundError
- [X] T051 [US2] src/domains/orders/ui/index.tsx の OrderList を実装。注文ID先頭8桁・注文日・商品数・合計金額・ステータス表示。Pagination・StatusBadge 使用
- [X] T052 [US2] src/domains/orders/ui/index.tsx の OrderDetail を実装。注文全情報表示。BackButton・StatusBadge・formatPrice・formatDateTime 使用
- [X] T053 [US2] src/app/(buyer)/orders/page.tsx を実装: useFetch + DataView + OrderList。ページネーション・注文クリックで詳細遷移
- [X] T054 [US2] src/app/(buyer)/orders/[id]/page.tsx を実装: useFetch + DataView + OrderDetail。戻るボタンで一覧へ
- [X] T055 [US2] pnpm test:unit:only tests/unit/domains/orders/us2/ で PASS 確認
- [X] T056 [US2] pnpm test:integration:only tests/integration/domains/orders/us2/ で PASS 確認
- [X] T057 [US2] pnpm test:e2e:green tests/e2e/orders-us2.spec.ts を Bash の run_in_background: true で実行し完了通知を待つ。PASS 確認
- [X] T058 [US2] pnpm green:lint src/domains/ tests/unit/domains/orders/us2/ tests/integration/domains/orders/us2/ tests/e2e/orders-us2.spec.ts を実行し exit 0 確認

### Refactor

- [X] T059 [US2] Green で変更した全ファイルを Read しレビュー。リファクタリング実施後、全テスト PASS 確認。コード変更なしの場合はテストスキップ

**チェックポイント**: US2 完了。注文履歴一覧・注文詳細が動作

---

## フェーズ 5: ユーザーストーリー 3 — 管理者の注文管理 (P3)

**ゴール**: 管理者が全注文を閲覧し、ステータスフィルタと遷移（ステートマシン）で管理できる

**独立テスト**: admin でログイン → 注文一覧表示 → ステータス絞り込み → ステータス更新（正常・異常遷移）

### Red

⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」

- [X] T060 [US3] AC-1〜AC-9 の Then 節を分解し帰結テーブルを出力
- [X] T061 [P] [US3] tests/unit/domains/orders/us3/usecase.test.ts を作成 (AC-1〜AC-9)。テスト対象: updateOrderStatus。ステートマシン遷移ルール全パターン（正常遷移5種 + 不正遷移2種）、admin 専用認可
- [X] T062 [P] [US3] tests/integration/domains/orders/us3/api.test.ts を作成 (AC-1〜AC-9)。UpdateOrderStatusInputSchema/GetOrdersInputSchema のスキーマ検証。ステータスフィルタ検証
- [X] T063 [US3] tests/e2e/orders-us3.spec.ts を作成 (AC-1〜AC-9)。管理者ナビリンク検証含む
- [X] T064 [US3] 帰結カバレッジ照合
- [X] T065 [P] [US3] pnpm test:unit:only tests/unit/domains/orders/us3/ を実行し FAIL 確認
- [X] T066 [P] [US3] pnpm test:integration:only tests/integration/domains/orders/us3/ を実行し FAIL 確認
- [X] T067 [US3] pnpm test:e2e:red tests/e2e/orders-us3.spec.ts を Bash の run_in_background: true で実行し完了通知を待つ。FAIL 確認
- [X] T068 [US3] pnpm red:lint tests/unit/domains/orders/us3/ tests/integration/domains/orders/us3/ tests/e2e/orders-us3.spec.ts を実行し exit 0 確認

### Green

- [ ] T069 [US3] src/domains/orders/api/index.ts の updateOrderStatus を実装。ステートマシン: validateStatusTransition(current, target) で遷移検証。admin 専用。サンプル参照
- [ ] T070 [US3] src/app/admin/orders/page.tsx を実装: useFetch + DataView + Select ステータスフィルタ + 注文テーブル + Pagination
- [ ] T071 [US3] src/app/admin/orders/[id]/page.tsx を実装: useFetch + DataView + ステータス更新（有効な遷移先のみ表示 + ConfirmDialog）
- [ ] T072 [US3] pnpm test:unit:only tests/unit/domains/orders/us3/ で PASS 確認
- [ ] T073 [US3] pnpm test:integration:only tests/integration/domains/orders/us3/ で PASS 確認
- [ ] T074 [US3] pnpm test:e2e:green tests/e2e/orders-us3.spec.ts を Bash の run_in_background: true で実行し完了通知を待つ。PASS 確認
- [ ] T075 [US3] pnpm green:lint src/domains/ tests/unit/domains/orders/us3/ tests/integration/domains/orders/us3/ tests/e2e/orders-us3.spec.ts を実行し exit 0 確認

### Refactor

- [ ] T076 [US3] Green で変更した全ファイルを Read しレビュー。リファクタリング実施後、全テスト PASS 確認。コード変更なしの場合はテストスキップ

**チェックポイント**: US3 完了。管理者による注文管理（フィルタ・ステータス更新）が動作

---

## フェーズ 6: ユーザーストーリー 4 — アクセス制御とリダイレクト (P4)

**ゴール**: 未ログインユーザーのリダイレクト・ログイン後復帰・購入者の管理者ページアクセス拒否

**独立テスト**: 未ログインで /checkout, /orders にアクセス → ログイン → 元ページ復帰。buyer で /admin/orders → アクセス拒否

### Red

⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」

- [ ] T077 [US4] AC-1〜AC-4 の Then 節を分解し帰結テーブルを出力
- [ ] T078 [P] [US4] tests/unit/domains/orders/us4/usecase.test.ts を作成 (AC-4)。テスト対象: getOrders/getOrderById の認可チェック（buyer が admin 操作を試行）
- [ ] T079 [P] [US4] tests/integration/domains/orders/us4/api.test.ts を作成 (AC-1〜AC-4)。API レベルの認証・認可検証
- [ ] T080 [US4] tests/e2e/orders-us4.spec.ts を作成 (AC-1〜AC-4)。未ログインリダイレクト・ログイン後復帰・buyer の管理者ページアクセス拒否
- [ ] T081 [US4] 帰結カバレッジ照合
- [ ] T082 [P] [US4] pnpm test:unit:only tests/unit/domains/orders/us4/ を実行し FAIL 確認
- [ ] T083 [P] [US4] pnpm test:integration:only tests/integration/domains/orders/us4/ を実行し FAIL 確認
- [ ] T084 [US4] pnpm test:e2e:red tests/e2e/orders-us4.spec.ts を Bash の run_in_background: true で実行し完了通知を待つ。FAIL 確認
- [ ] T085 [US4] pnpm red:lint tests/unit/domains/orders/us4/ tests/integration/domains/orders/us4/ tests/e2e/orders-us4.spec.ts を実行し exit 0 確認

### Green

- [ ] T086 [US4] アクセス制御は BuyerLayout/AdminLayout で自動処理済み。US1〜US3 の実装で認証・認可が動作していることを確認。不足があれば追加実装
- [ ] T087 [US4] pnpm test:unit:only tests/unit/domains/orders/us4/ で PASS 確認
- [ ] T088 [US4] pnpm test:integration:only tests/integration/domains/orders/us4/ で PASS 確認
- [ ] T089 [US4] pnpm test:e2e:green tests/e2e/orders-us4.spec.ts を Bash の run_in_background: true で実行し完了通知を待つ。PASS 確認
- [ ] T090 [US4] pnpm green:lint src/domains/ tests/unit/domains/orders/us4/ tests/integration/domains/orders/us4/ tests/e2e/orders-us4.spec.ts を実行し exit 0 確認

### Refactor

- [ ] T091 [US4] Green で変更した全ファイルを Read しレビュー。リファクタリング実施後、全テスト PASS 確認。コード変更なしの場合はテストスキップ

**チェックポイント**: US4 完了。アクセス制御・リダイレクト・権限拒否が動作

---

## フェーズ 7: 最終仕上げとリグレッション確認

**目的**: 全体品質確認と最終検証

- [ ] T092 pnpm typecheck を実行し exit 0 確認
- [ ] T093 pnpm lint を実行し exit 0 確認
- [ ] T094 pnpm test:unit --coverage を実行しカバレッジ 80% 以上を確認
- [ ] T095 pnpm test:integration を実行し全テスト PASS 確認
- [ ] T096 pnpm test:e2e:full を Bash の run_in_background: true で実行し完了通知を待つ。全テスト PASS 確認
- [ ] T097 tasks.md の全タスクチェックボックスが [X] であることを最終確認

---

## 依存関係と実行順序

### フェーズ依存関係

- **フェーズ 1（セットアップ）**: 依存なし — 即座に開始可能
- **フェーズ 2（基盤）**: フェーズ 1 完了後 — 全ユーザーストーリーをブロック
- **フェーズ 2b（スキャフォールディング）**: フェーズ 2 完了後 — Red テスト作成をブロック
- **フェーズ 3〜6（ユーザーストーリー）**: フェーズ 2b 完了後。優先度順に P1 → P2 → P3 → P4
- **フェーズ 7（最終仕上げ）**: 全ユーザーストーリー完了後

### ユーザーストーリー依存関係

- **US1 (P1)**: 独立。カート機能（002-cart-management）実装済みが前提
- **US2 (P2)**: US1 の createOrder が動作していること（注文が存在する前提）
- **US3 (P3)**: US1 で注文が作成されていること。US2 とは独立
- **US4 (P4)**: US1〜US3 のページが存在すること。BuyerLayout/AdminLayout の認証機能に依存

### 並列実行の機会

- T001, T002: 並列可能
- T003, T004: 並列可能
- T006, T007: 並列可能（異なるファイル）
- Red 内の Unit/Integration テスト作成: 並列可能（[P] マーク）
- Red 内の Unit/Integration テスト実行: 並列可能（[P] マーク）

---

## 実装戦略

### MVP（US1 のみ）

1. フェーズ 1〜2b 完了 → 基盤準備
2. フェーズ 3: US1 完了 → チェックアウト→注文確定→完了画面が動作
3. **検証**: カートから注文完了まで一連のフローが機能
4. 必要に応じてデプロイ/デモ

### 段階的デリバリー

1. US1 完了 → 購入フロー完成（MVP）
2. US2 追加 → 購入者が注文履歴を確認可能
3. US3 追加 → 管理者が注文を管理可能
4. US4 追加 → セキュリティ強化

---

## 備考

- [P] = 異なるファイル、未完了タスクへの依存なし
- 各 US の Red/Green/Refactor サイクルを厳守
- E2E テストは必ず `run_in_background: true` で実行し完了通知を待つ
- ステータス遷移はステートマシンパターンで厳密に管理（research.md Decision 2）
- OrderSchema の金額フィールド変更（totalAmount → subtotal/tax/total）は全 US に影響するためフェーズ 2 で実施
