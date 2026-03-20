# タスク: カタログ閲覧機能

**入力**: `specs/001-catalog-browse/` の設計ドキュメント
**前提**: plan.md（必須）, spec.md（必須）, research.md, data-model.md, contracts/

**テスト**: TDD 必須（憲章 III）。各ストーリーで Red → Green → Refactor サイクルを厳守する。

**構成**: タスクはユーザーストーリー単位でグループ化し、独立した実装・テストを可能にする。

## フォーマット: `[ID] [P?] [Story] 説明`

- **[P]**: 並列実行可能（異なるファイル、依存関係なし）
- **[Story]**: 対応するユーザーストーリー（US1, US2, US3）
- ファイルパスを必ず含める

---

## フェーズ 1: セットアップ

**目的**: プロジェクト初期化と依存関係の準備

- [X] T001 `pnpm install` で依存関係をインストール
- [X] T002 `pnpm exec playwright install --with-deps chromium` で E2E テスト用ブラウザをインストール

---

## フェーズ 2: 基盤（ブロッキング前提条件）

**目的**: すべてのユーザーストーリーの前提となる契約・インフラ変更

**⚠️ CRITICAL**: このフェーズが完了するまでユーザーストーリーの作業は開始できない

- [X] T003 src/contracts/catalog.ts を変更: ProductSchema に `stock: z.number().int().min(0)` 追加、GetProductsInputSchema に `keyword: z.string().optional()` 追加、limit デフォルト値を 20→12 に変更、ProductRepository の findAll params に `keyword?: string` 追加、count に `keyword?: string` パラメータ追加（R1, R2, R3, R4）
- [X] T004 src/infrastructure/repositories/product.ts を変更: PRODUCTS を 15 件以上に拡充（Lorem Picsum 画像 URL、stock フィールド追加、在庫切れ商品 2 件、画像未設定商品 1 件、draft 商品 1 件含む）、findAll に keyword 部分一致検索対応、count に keyword 対応（R5, R3）

**チェックポイント**: 契約・インフラ基盤完了 — ユーザーストーリー実装を開始可能

---

## フェーズ 2b: スキャフォールディング

**目的**: plan.md のプロジェクト構造に基づき、全ユーザーストーリー分のスタブを一括生成する。Red テスト作成の前提条件。

- [X] T005 前準備: `.specify/architecture.md` を Read し Barrel Exports・Test IDs・Hooks・Seed Data・Pages・Domain UI Mapping・Custom Events・Auth Matrix・Contracts を把握。該当コンポーネントソース（ProductCard, ImagePlaceholder, Pagination, BackButton, SearchBar, StatusBadge, Button, DataView, Empty, useFetch, formatPrice）を Read。`src/app/(samples)/sample/api/catalog/products/route.ts` を Read。サンプルドメイン UI `src/samples/domains/catalog/ui/ProductList.tsx`, `src/samples/domains/catalog/ui/ProductDetail.tsx` を Read
- [X] T006 src/app/api/catalog/products/route.ts を `createRouteHandler()` で書き換え（手書き try-catch 禁止）。keyword クエリパラメータ対応、limit デフォルト 12。サンプル Route を参照（R9）
- [X] T007 src/domains/catalog/api/index.ts のスタブを更新: 先頭に `// @see barrel:` コメント付与（実行時に Read 結果から生成）。全関数は `throw new NotImplementedError()`（JSX 返却禁止）
- [X] T008 src/domains/catalog/ui/index.tsx のスタブを更新: 先頭に `// @see barrel:` コメント付与（実行時に Read 結果から生成）。ProductList, ProductDetail ともに `throw new NotImplementedError()`（JSX 返却禁止）
- [X] T009 src/app/(buyer)/nav.ts に `{ href: '/catalog', label: '商品一覧' }` エントリを追加（R10）
- [X] T010 `pnpm scaffold:lint` を実行し exit 0 を確認

**チェックポイント**: スキャフォールディング完了 — Red テスト作成を開始可能

---

## フェーズ 3: ユーザーストーリー 1 — 商品一覧表示 (P1) 🎯 MVP

**ゴール**: 購入者が公開中の商品一覧をカード形式で閲覧でき、12件/ページのページネーションで全商品を確認できる

**独立テスト**: 商品一覧ページにアクセスし、商品カード表示・ページネーション・在庫切れ表示・空状態メッセージを確認

### Red

⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」

- [X] T011 [US1] AC-1〜AC-6 の Then 節を分解し帰結テーブル（AC番号・Then節・帰結・アサーション対象の4列）を出力
- [X] T012 [P] [US1] tests/unit/domains/catalog/us1/usecase.test.ts を作成 (AC-1,2,3,5,6, FR-002,FR-015)。テスト対象: getProducts。`pnpm test:unit:only tests/unit/domains/catalog/us1/ 2>&1` で FAIL 確認
- [X] T013 [P] [US1] tests/unit/domains/catalog/us1/ui.test.tsx を作成 (AC-1,2,3,4,5, FR-001,FR-003,FR-004,FR-005)。テスト対象: ProductList。`pnpm test:unit:only tests/unit/domains/catalog/us1/ 2>&1` で FAIL 確認
- [X] T014 [P] [US1] tests/integration/domains/catalog/us1/api.test.ts を作成 (AC-1,2,3,6, FR-002,FR-015)。テスト対象: GET /api/catalog/products。`pnpm test:integration:only tests/integration/domains/catalog/us1/ 2>&1` で FAIL 確認
- [X] T015 [US1] tests/e2e/catalog-us1.spec.ts を作成 (AC-1,2,3,4,5,6)。ヘッダーナビに「商品一覧」リンク存在を検証。`pnpm test:e2e:red tests/e2e/catalog-us1.spec.ts 2>&1` で FAIL 確認
- [X] T016 [US1] 帰結カバレッジ照合: T011 のテーブルの各帰結に対応する expect() が T012〜T015 のテストコードに存在するか照合。未カバーがあればテスト追記
- [X] T017 [US1] `pnpm red:lint tests/unit/domains/catalog/us1/ tests/integration/domains/catalog/us1/ tests/e2e/catalog-us1.spec.ts` exit 0 を確認

### Green

- [X] T018 [US1] src/domains/catalog/api/index.ts の getProducts を実装。サンプル参照。`pnpm test:unit:only tests/unit/domains/catalog/us1/ 2>&1` で PASS 確認
- [X] T019 [US1] src/domains/catalog/ui/index.tsx の ProductList を実装（SearchBar+ProductCard+Pagination+StatusBadge+DataView+useFetch+formatPrice 使用）。`pnpm test:unit:only tests/unit/domains/catalog/us1/ 2>&1` で PASS 確認
- [X] T020 [US1] `pnpm test:integration:only tests/integration/domains/catalog/us1/ 2>&1` で PASS 確認
- [X] T021 [US1] `pnpm test:e2e:green tests/e2e/catalog-us1.spec.ts 2>&1` で PASS 確認
- [X] T022 [US1] `pnpm green:lint src/domains/ tests/unit/domains/catalog/us1/ tests/integration/domains/catalog/us1/ tests/e2e/catalog-us1.spec.ts` exit 0 を確認

### Refactor

- [X] T023 [US1] 当該ストーリーで変更したコードのみリファクタリング。`pnpm test:unit:only tests/unit/domains/catalog/us1/ 2>&1` && `pnpm test:integration:only tests/integration/domains/catalog/us1/ 2>&1` && `pnpm test:e2e:green tests/e2e/catalog-us1.spec.ts 2>&1` で PASS 確認

**チェックポイント**: US1 完了 — 商品一覧が独立して動作・テスト可能

---

## フェーズ 4: ユーザーストーリー 2 — 商品詳細表示 (P2)

**ゴール**: 購入者が商品詳細ページで商品情報を確認し、カートに追加できる（在庫切れ時はボタン無効化）

**独立テスト**: 商品詳細ページに直接アクセスし、商品情報表示・カート追加ボタン状態・プレースホルダー画像・戻るナビを確認

### Red

⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」

- [X] T024 [US2] AC-1〜AC-5 の Then 節を分解し帰結テーブルを出力
- [X] T025 [P] [US2] tests/unit/domains/catalog/us2/usecase.test.ts を作成 (AC-1,5, FR-006,FR-015)。テスト対象: getProductById。`pnpm test:unit:only tests/unit/domains/catalog/us2/ 2>&1` で FAIL 確認
- [X] T026 [P] [US2] tests/unit/domains/catalog/us2/ui.test.tsx を作成 (AC-1,2,3,4, FR-007,FR-008,FR-009,FR-010,FR-011)。テスト対象: ProductDetail。`pnpm test:unit:only tests/unit/domains/catalog/us2/ 2>&1` で FAIL 確認
- [X] T027 [P] [US2] tests/integration/domains/catalog/us2/api.test.ts を作成 (AC-1,5, FR-006)。テスト対象: GET /api/catalog/products/:id。`pnpm test:integration:only tests/integration/domains/catalog/us2/ 2>&1` で FAIL 確認
- [X] T028 [US2] tests/e2e/catalog-us2.spec.ts を作成 (AC-1,2,3,4,5)。`pnpm test:e2e:red tests/e2e/catalog-us2.spec.ts 2>&1` で FAIL 確認
- [X] T029 [US2] 帰結カバレッジ照合: T024 のテーブルの各帰結に対応する expect() が T025〜T028 のテストコードに存在するか照合。未カバーがあればテスト追記
- [X] T030 [US2] `pnpm red:lint tests/unit/domains/catalog/us2/ tests/integration/domains/catalog/us2/ tests/e2e/catalog-us2.spec.ts` exit 0 を確認

### Green

- [X] T031 [US2] src/domains/catalog/api/index.ts の getProductById を実装。サンプル参照。`pnpm test:unit:only tests/unit/domains/catalog/us2/ 2>&1` で PASS 確認
- [X] T032 [US2] src/domains/catalog/ui/index.tsx の ProductDetail を実装（ImagePlaceholder+BackButton+Button+formatPrice 使用、カート追加は POST /api/cart/items へリクエスト送信）。`pnpm test:unit:only tests/unit/domains/catalog/us2/ 2>&1` で PASS 確認
- [X] T033 [US2] `pnpm test:integration:only tests/integration/domains/catalog/us2/ 2>&1` で PASS 確認
- [X] T034 [US2] `pnpm test:e2e:green tests/e2e/catalog-us2.spec.ts 2>&1` で PASS 確認
- [X] T035 [US2] `pnpm green:lint src/domains/ tests/unit/domains/catalog/us2/ tests/integration/domains/catalog/us2/ tests/e2e/catalog-us2.spec.ts` exit 0 を確認

### Refactor

- [X] T036 [US2] 当該ストーリーで変更したコードのみリファクタリング。`pnpm test:unit:only tests/unit/domains/catalog/us2/ 2>&1` && `pnpm test:integration:only tests/integration/domains/catalog/us2/ 2>&1` && `pnpm test:e2e:green tests/e2e/catalog-us2.spec.ts 2>&1` で PASS 確認

**チェックポイント**: US1 + US2 が独立して動作・テスト可能

---

## フェーズ 5: ユーザーストーリー 3 — 商品検索 (P3)

**ゴール**: 購入者がキーワードで商品を検索し、商品名・説明文に一致する商品を見つけられる

**独立テスト**: 検索キーワード入力→検索結果表示→クリアで全件復帰を確認

### Red

⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」

- [X] T037 [US3] AC-1〜AC-4 の Then 節を分解し帰結テーブルを出力
- [X] T038 [P] [US3] tests/unit/domains/catalog/us3/usecase.test.ts を作成 (AC-1,2,4, FR-012)。テスト対象: getProducts（keyword 指定時）。`pnpm test:unit:only tests/unit/domains/catalog/us3/ 2>&1` で FAIL 確認
- [X] T039 [P] [US3] tests/integration/domains/catalog/us3/api.test.ts を作成 (AC-1,2,4, FR-012)。テスト対象: GET /api/catalog/products?keyword=xxx。`pnpm test:integration:only tests/integration/domains/catalog/us3/ 2>&1` で FAIL 確認
- [X] T040 [US3] tests/e2e/catalog-us3.spec.ts を作成 (AC-1,2,3,4)。`pnpm test:e2e:red tests/e2e/catalog-us3.spec.ts 2>&1` で FAIL 確認
- [X] T041 [US3] 帰結カバレッジ照合: T037 のテーブルの各帰結に対応する expect() が T038〜T040 のテストコードに存在するか照合。未カバーがあればテスト追記
- [X] T042 [US3] `pnpm red:lint tests/unit/domains/catalog/us3/ tests/integration/domains/catalog/us3/ tests/e2e/catalog-us3.spec.ts` exit 0 を確認

### Green

- [X] T043 [US3] getProducts の keyword 検索ロジックが US1 で実装済みであることを確認（追加実装が必要な場合のみ対応）。`pnpm test:unit:only tests/unit/domains/catalog/us3/ 2>&1` で PASS 確認
- [X] T044 [US3] ProductList の SearchBar 連携が US1 で実装済みであることを確認（追加実装が必要な場合のみ対応）。`pnpm test:integration:only tests/integration/domains/catalog/us3/ 2>&1` で PASS 確認
- [X] T045 [US3] `pnpm test:e2e:green tests/e2e/catalog-us3.spec.ts 2>&1` で PASS 確認
- [X] T046 [US3] `pnpm green:lint src/domains/ tests/unit/domains/catalog/us3/ tests/integration/domains/catalog/us3/ tests/e2e/catalog-us3.spec.ts` exit 0 を確認

### Refactor

- [X] T047 [US3] 当該ストーリーで変更したコードのみリファクタリング。`pnpm test:unit:only tests/unit/domains/catalog/us3/ 2>&1` && `pnpm test:integration:only tests/integration/domains/catalog/us3/ 2>&1` && `pnpm test:e2e:green tests/e2e/catalog-us3.spec.ts 2>&1` で PASS 確認

**チェックポイント**: 全ユーザーストーリーが独立して動作・テスト可能

---

## フェーズ 6: 仕上げとクロスカッティング

**目的**: 全件リグレッション確認

- [X] T048 `pnpm typecheck` で型チェック PASS 確認
- [X] T049 `pnpm lint` で ESLint エラー 0 件確認
- [X] T050 `pnpm test:unit --coverage` でカバレッジ 80% 以上確認
- [X] T051 `pnpm test:integration` で全統合テスト PASS 確認
- [X] T052 `pnpm test:e2e:full` で全 E2E テスト PASS 確認
- [X] T053 specs/001-catalog-browse/quickstart.md の手順に従い手動動作確認

---

## 依存関係と実行順序

### フェーズ依存関係

- **フェーズ 1（セットアップ）**: 依存なし — 即座に開始可能
- **フェーズ 2（基盤）**: フェーズ 1 完了後 — すべてのユーザーストーリーをブロック
- **フェーズ 2b（スキャフォールディング）**: フェーズ 2 完了後 — Red テスト作成をブロック
- **フェーズ 3〜5（ユーザーストーリー）**: フェーズ 2b 完了後、優先度順に P1 → P2 → P3
- **フェーズ 6（仕上げ）**: すべてのユーザーストーリー完了後

### ユーザーストーリー依存関係

- **US1（P1）**: フェーズ 2b 完了後に開始。他ストーリーへの依存なし
- **US2（P2）**: US1 完了後に開始（getProductById は独立だが、ProductDetail は ProductList からの遷移を前提）
- **US3（P3）**: US1 完了後に開始（検索は商品一覧の拡張機能）

### 並列実行可能タスク

- T012, T013, T014 は並列実行可能（異なるテストファイル）
- T025, T026, T027 は並列実行可能
- T038, T039 は並列実行可能

---

## 実装戦略

### MVP ファースト（US1 のみ）

1. フェーズ 1: セットアップ完了
2. フェーズ 2: 基盤完了（CRITICAL）
3. フェーズ 2b: スキャフォールディング完了
4. フェーズ 3: US1 完了
5. **停止して検証**: 商品一覧が独立して動作することを確認

### インクリメンタルデリバリー

1. セットアップ + 基盤 + スキャフォールディング → 基盤準備完了
2. US1 追加 → 独立テスト → デモ可能（MVP!）
3. US2 追加 → 独立テスト → 商品詳細が利用可能
4. US3 追加 → 独立テスト → 検索機能が利用可能
5. 仕上げ → 全件リグレッション確認

---

## 備考

- [P] タスク = 異なるファイル、依存関係なし
- [Story] ラベルは特定のユーザーストーリーへのトレーサビリティ
- 各ユーザーストーリーは独立して完了・テスト可能
- テストが FAIL することを確認してから実装
- 各タスクまたは論理グループの完了後にコミット
- チェックポイントで停止してストーリーを独立検証可能
