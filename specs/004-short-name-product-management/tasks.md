# タスク: 商品管理機能

**入力**: `/specs/004-short-name-product-management/` の設計ドキュメント
**前提**: plan.md（必須）, spec.md（必須）, research.md, data-model.md, contracts/

**テスト**: TDD 必須（Red-Green-Refactor）

**構成**: ユーザーストーリー単位でタスクをグループ化し、独立した実装・テストを可能にする

## フォーマット: `[ID] [P?] [Story] 説明`

- **[P]**: 並列実行可能（異なるファイル、依存なし）
- **[Story]**: 対応するユーザーストーリー（US1, US2, US3, US4）
- 正確なファイルパスを記述に含める

---

## フェーズ 1: セットアップ

**目的**: プロジェクト初期化と依存関係の確認

- [ ] T001 pnpm install で依存関係をインストール
- [ ] T002 pnpm exec playwright install --with-deps chromium で E2E ブラウザをインストール

---

## フェーズ 2: 基盤整備（CQRS リファクタリング）

**目的**: catalog ドメインの読み取り専用化と product 契約の新規作成。全ユーザーストーリーの前提条件

**⚠️ 重要**: このフェーズが完了するまでユーザーストーリーの作業は開始不可

- [ ] T003 [P] src/contracts/catalog.ts — ProductRepository を ProductReadRepository にリネーム（create/update/delete メソッド削除）。CreateProduct/UpdateProduct/DeleteProduct スキーマを削除
- [ ] T004 [P] src/contracts/product.ts — GetAdminProducts, GetAdminProductById, CreateProduct, UpdateProduct, DeleteProduct スキーマ + ProductWriteRepository インターフェースを新規作成
- [ ] T005 src/infrastructure/repositories/product.ts — productReadRepository（ProductReadRepository 実装）+ productWriteRepository（ProductWriteRepository 実装）を個別エクスポート。既存 productRepository は削除
- [ ] T006 src/domains/catalog/api/index.ts — createProduct/updateProduct/deleteProduct スタブを削除。CatalogContext.repository の型を ProductReadRepository に変更
- [ ] T007 [P] src/app/api/catalog/products/route.ts — POST ハンドラと createProduct import を削除。GET のみ維持
- [ ] T008 [P] src/app/api/catalog/products/[id]/route.ts — PUT/DELETE ハンドラと updateProduct/deleteProduct import を削除。GET のみ維持

**チェックポイント**: catalog ドメインが読み取り専用になり、TypeScript コンパイルが通ること

---

## フェーズ 2b: スキャフォールディング

**目的**: plan.md のプロジェクト構造に基づき全ユーザーストーリー分のスタブを一括生成。Red テスト作成の前提条件

- [ ] T009 前準備 — `.specify/architecture.md` を Read し Barrel Exports・Test IDs・Hooks・Seed Data・Pages・Domain UI Mapping・Auth Matrix・Contracts を把握。`src/app/(samples)/sample/api/` の対応サンプル Route を Read。サンプルドメイン UI を Read して使用例を把握
- [ ] T010 src/app/api/admin/products/route.ts — createRouteHandler() で GET + POST スタブを生成（手書き try-catch 禁止）
- [ ] T011 src/app/api/admin/products/[id]/route.ts — createRouteHandler() で GET + PUT + DELETE スタブを生成（手書き try-catch 禁止）
- [ ] T012 src/domains/product/api/index.ts — listProducts, getProduct, createProduct, updateProduct, deleteProduct を NotImplementedError スタブで作成。先頭に `// @see barrel:` コメント付与（実行時に Read 結果から生成）
- [ ] T013 src/domains/product/ui/index.tsx — AdminProductList, AdminProductForm を NotImplementedError スタブで作成（JSX 返却禁止）。先頭に `// @see barrel:` コメント付与（実行時に Read 結果から生成）
- [ ] T014 src/app/admin/products/page.tsx — useFetch + DataView + AdminProductList のコンテナ実装
- [ ] T015 src/app/admin/products/new/page.tsx — useFormSubmit + AdminProductForm（登録モード）のコンテナ実装
- [ ] T016 src/app/admin/products/[id]/edit/page.tsx — useFetch + useFormSubmit + AdminProductForm（編集モード）のコンテナ実装
- [ ] T017 src/app/admin/nav.ts — `{ href: '/admin/products', label: '商品管理' }` エントリを追加
- [ ] T018 pnpm scaffold:lint を実行し exit 0 を確認

**チェックポイント**: 全スタブが生成され scaffold:lint が PASS。Red テスト作成の準備完了

---

## フェーズ 3: ユーザーストーリー 1 — 商品一覧表示とステータス変更（優先度: P1）🎯 MVP

**ゴール**: 管理者が全商品をテーブル形式で一覧確認し、ステータスをドロップダウンから即時変更できる

**独立テスト**: 管理者でログイン → /admin/products にアクセス → 商品テーブル表示 → ステータスドロップダウン変更 → 即時反映

### Red

⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」

- [ ] T019 [US1] spec.md の US1 全 AC（AC-1〜AC-6）の Then 節を分解し帰結テーブルを出力
- [ ] T020 [P] [US1] tests/unit/domains/product/us1/usecase.test.ts を作成 (AC-1, AC-2, AC-3, AC-6, FR-001〜FR-003, FR-015)。テスト対象: listProducts, updateProduct
- [ ] T021 [P] [US1] tests/unit/domains/product/us1/ui.test.tsx を作成 (AC-1, AC-3, AC-4, AC-5, FR-001, FR-003, FR-013, FR-014)。テスト対象: AdminProductList
- [ ] T022 [P] [US1] tests/integration/domains/product/us1/api.test.ts を作成 (AC-1, AC-2, AC-3, AC-6)。テスト対象: listProducts, updateProduct の契約検証
- [ ] T023 [US1] tests/e2e/product-us1.spec.ts を作成 (AC-1〜AC-6)。ナビリンク検証必須。`run_in_background: true` で実行
- [ ] T024 [US1] 帰結カバレッジ照合 — 全テストファイルを Read し expect() 一覧から照合テーブルを出力。未カバーの帰結はテスト追記
- [ ] T025 [P] [US1] pnpm test:unit:only tests/unit/domains/product/us1/ を実行し FAIL 確認
- [ ] T026 [P] [US1] pnpm test:integration:only tests/integration/domains/product/us1/ を実行し FAIL 確認
- [ ] T027 [US1] pnpm test:e2e:red tests/e2e/product-us1.spec.ts を Bash の `run_in_background: true` で実行し完了通知後 FAIL 確認。禁止: パイプ、nohup、&
- [ ] T028 [US1] pnpm red:lint tests/unit/domains/product/us1/ tests/integration/domains/product/us1/ tests/e2e/product-us1.spec.ts を実行し exit 0 確認

### Green

- [ ] T029 [US1] src/domains/product/api/index.ts の listProducts を実装 (FR-001, FR-002)。productReadRepository で全ステータスの商品を取得、デフォルト 20 件ページネーション
- [ ] T030 [US1] src/domains/product/api/index.ts の updateProduct を実装 (FR-003, FR-007)。productWriteRepository で部分更新（ステータス変更含む）
- [ ] T031 [US1] src/domains/product/ui/index.tsx の AdminProductList を実装 (FR-001, FR-003, FR-013, FR-014)。テーブル表示 + ステータスドロップダウン + ページネーション + 新規登録ボタン + 編集リンク
- [ ] T032 [US1] src/app/api/admin/products/route.ts の GET を実装、src/app/api/admin/products/[id]/route.ts の PUT を実装
- [ ] T033 [US1] src/app/admin/products/page.tsx を実装（useFetch + DataView + AdminProductList 接続）
- [ ] T034 [US1] pnpm test:unit:only tests/unit/domains/product/us1/ を実行し PASS 確認
- [ ] T035 [US1] pnpm test:integration:only tests/integration/domains/product/us1/ を実行し PASS 確認
- [ ] T036 [US1] pnpm test:e2e:green tests/e2e/product-us1.spec.ts を Bash の `run_in_background: true` で実行し完了通知後 PASS 確認。禁止: パイプ、nohup、&
- [ ] T037 [US1] pnpm green:lint src/domains/ tests/unit/domains/product/us1/ tests/integration/domains/product/us1/ tests/e2e/product-us1.spec.ts を実行し exit 0 確認

### Refactor

- [ ] T038 [US1] Green で変更した全ファイルを Read しレビュー。リファクタリング実施（当該ストーリーのみ）
- [ ] T039 [US1] コード変更ありの場合: 全テスト（単体・統合・E2E）を実行し PASS 確認。E2E: pnpm test:e2e:green tests/e2e/product-us1.spec.ts を `run_in_background: true` で実行。変更なしの場合: スキップ

**チェックポイント**: 管理者が商品一覧の閲覧とステータス変更を行える。MVP 完了

---

## フェーズ 4: ユーザーストーリー 2 — 商品新規登録（優先度: P2）

**ゴール**: 管理者が新しい商品を登録できる。登録後は「下書き」ステータスで作成される

**独立テスト**: 管理者でログイン → /admin/products/new → 必須項目入力 → 登録 → 一覧に「下書き」で表示

### Red

⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」

- [ ] T040 [US2] spec.md の US2 全 AC（AC-1〜AC-5）の Then 節を分解し帰結テーブルを出力
- [ ] T041 [P] [US2] tests/unit/domains/product/us2/usecase.test.ts を作成 (AC-1, AC-2, AC-3, AC-5, FR-004〜FR-006, FR-016)。テスト対象: createProduct
- [ ] T042 [P] [US2] tests/unit/domains/product/us2/ui.test.tsx を作成 (AC-1, AC-2, AC-3, AC-4, AC-5, FR-004, FR-005, FR-012)。テスト対象: AdminProductForm（登録モード）
- [ ] T043 [P] [US2] tests/integration/domains/product/us2/api.test.ts を作成 (AC-1, AC-2, AC-3, AC-5)。テスト対象: createProduct の契約検証
- [ ] T044 [US2] tests/e2e/product-us2.spec.ts を作成 (AC-1〜AC-5)。`run_in_background: true` で実行
- [ ] T045 [US2] 帰結カバレッジ照合 — 全テストファイルを Read し expect() 一覧から照合テーブルを出力。未カバーの帰結はテスト追記
- [ ] T046 [P] [US2] pnpm test:unit:only tests/unit/domains/product/us2/ を実行し FAIL 確認
- [ ] T047 [P] [US2] pnpm test:integration:only tests/integration/domains/product/us2/ を実行し FAIL 確認
- [ ] T048 [US2] pnpm test:e2e:red tests/e2e/product-us2.spec.ts を Bash の `run_in_background: true` で実行し完了通知後 FAIL 確認。禁止: パイプ、nohup、&
- [ ] T049 [US2] pnpm red:lint tests/unit/domains/product/us2/ tests/integration/domains/product/us2/ tests/e2e/product-us2.spec.ts を実行し exit 0 確認

### Green

- [ ] T050 [US2] src/domains/product/api/index.ts の createProduct を実装 (FR-004〜FR-006)。stock デフォルト 0、status 強制 draft
- [ ] T051 [US2] src/domains/product/ui/index.tsx の AdminProductForm を実装 (FR-004, FR-005, FR-011, FR-012, FR-016)。登録・編集兼用フォーム。TextInput/TextArea/Select/FormField/Button/BackButton/AlertBanner を使用
- [ ] T052 [US2] src/app/api/admin/products/route.ts の POST を実装
- [ ] T053 [US2] src/app/admin/products/new/page.tsx を実装（useFormSubmit + AdminProductForm 接続）
- [ ] T054 [US2] pnpm test:unit:only tests/unit/domains/product/us2/ を実行し PASS 確認
- [ ] T055 [US2] pnpm test:integration:only tests/integration/domains/product/us2/ を実行し PASS 確認
- [ ] T056 [US2] pnpm test:e2e:green tests/e2e/product-us2.spec.ts を Bash の `run_in_background: true` で実行し完了通知後 PASS 確認。禁止: パイプ、nohup、&
- [ ] T057 [US2] pnpm green:lint src/domains/ tests/unit/domains/product/us2/ tests/integration/domains/product/us2/ tests/e2e/product-us2.spec.ts を実行し exit 0 確認

### Refactor

- [ ] T058 [US2] Green で変更した全ファイルを Read しレビュー。リファクタリング実施（当該ストーリーのみ）
- [ ] T059 [US2] コード変更ありの場合: 全テスト（単体・統合・E2E）を実行し PASS 確認。E2E: pnpm test:e2e:green tests/e2e/product-us2.spec.ts を `run_in_background: true` で実行。変更なしの場合: スキップ

**チェックポイント**: 管理者が商品を新規登録でき、一覧・ステータス変更と合わせて動作する

---

## フェーズ 5: ユーザーストーリー 3 — 商品編集（優先度: P3）

**ゴール**: 管理者が既存商品の情報を編集できる。編集ページで既存データがプリロードされる

**独立テスト**: 管理者でログイン → 一覧から編集リンクをクリック → 既存データがフォームに表示 → 価格変更 → 保存 → 一覧で価格更新確認

### Red

⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」

- [ ] T060 [US3] spec.md の US3 全 AC（AC-1〜AC-5）の Then 節を分解し帰結テーブルを出力
- [ ] T061 [P] [US3] tests/unit/domains/product/us3/usecase.test.ts を作成 (AC-1, AC-2, AC-3, AC-5, FR-007〜FR-009)。テスト対象: getProduct, updateProduct（部分更新・バリデーション）
- [ ] T062 [P] [US3] tests/unit/domains/product/us3/ui.test.tsx を作成 (AC-1, AC-2, AC-3, AC-4, FR-008, FR-011, FR-012)。テスト対象: AdminProductForm（編集モード・プリロード）
- [ ] T063 [P] [US3] tests/integration/domains/product/us3/api.test.ts を作成 (AC-1, AC-2, AC-3, AC-5)。テスト対象: getProduct, updateProduct の契約検証
- [ ] T064 [US3] tests/e2e/product-us3.spec.ts を作成 (AC-1〜AC-5)。`run_in_background: true` で実行
- [ ] T065 [US3] 帰結カバレッジ照合 — 全テストファイルを Read し expect() 一覧から照合テーブルを出力。未カバーの帰結はテスト追記
- [ ] T066 [P] [US3] pnpm test:unit:only tests/unit/domains/product/us3/ を実行し FAIL 確認
- [ ] T067 [P] [US3] pnpm test:integration:only tests/integration/domains/product/us3/ を実行し FAIL 確認
- [ ] T068 [US3] pnpm test:e2e:red tests/e2e/product-us3.spec.ts を Bash の `run_in_background: true` で実行し完了通知後 FAIL 確認。禁止: パイプ、nohup、&
- [ ] T069 [US3] pnpm red:lint tests/unit/domains/product/us3/ tests/integration/domains/product/us3/ tests/e2e/product-us3.spec.ts を実行し exit 0 確認

### Green

- [ ] T070 [US3] src/domains/product/api/index.ts の getProduct を実装 (FR-008, FR-009)。productReadRepository で商品取得、存在しない ID で NotFoundError
- [ ] T071 [US3] src/app/api/admin/products/[id]/route.ts の GET を実装
- [ ] T072 [US3] src/app/admin/products/[id]/edit/page.tsx を実装（useFetch + useFormSubmit + AdminProductForm 接続、既存データプリロード）
- [ ] T073 [US3] pnpm test:unit:only tests/unit/domains/product/us3/ を実行し PASS 確認
- [ ] T074 [US3] pnpm test:integration:only tests/integration/domains/product/us3/ を実行し PASS 確認
- [ ] T075 [US3] pnpm test:e2e:green tests/e2e/product-us3.spec.ts を Bash の `run_in_background: true` で実行し完了通知後 PASS 確認。禁止: パイプ、nohup、&
- [ ] T076 [US3] pnpm green:lint src/domains/ tests/unit/domains/product/us3/ tests/integration/domains/product/us3/ tests/e2e/product-us3.spec.ts を実行し exit 0 確認

### Refactor

- [ ] T077 [US3] Green で変更した全ファイルを Read しレビュー。リファクタリング実施（当該ストーリーのみ）
- [ ] T078 [US3] コード変更ありの場合: 全テスト（単体・統合・E2E）を実行し PASS 確認。E2E: pnpm test:e2e:green tests/e2e/product-us3.spec.ts を `run_in_background: true` で実行。変更なしの場合: スキップ

**チェックポイント**: 管理者が商品を編集でき、一覧・登録・ステータス変更と合わせて動作する

---

## フェーズ 6: ユーザーストーリー 4 — 商品削除（優先度: P4）

**ゴール**: 管理者が不要な商品を削除できる。削除前に確認ダイアログで誤操作を防止する

**独立テスト**: 管理者でログイン → 一覧で削除ボタン → 確認ダイアログ表示 → 確認 → 商品が一覧から消える

### Red

⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」

- [ ] T079 [US4] spec.md の US4 全 AC（AC-1〜AC-3）の Then 節を分解し帰結テーブルを出力
- [ ] T080 [P] [US4] tests/unit/domains/product/us4/usecase.test.ts を作成 (AC-2, FR-010)。テスト対象: deleteProduct
- [ ] T081 [P] [US4] tests/unit/domains/product/us4/ui.test.tsx を作成 (AC-1, AC-2, AC-3, FR-010)。テスト対象: AdminProductList の削除機能（ConfirmDialog 連携）
- [ ] T082 [P] [US4] tests/integration/domains/product/us4/api.test.ts を作成 (AC-2)。テスト対象: deleteProduct の契約検証
- [ ] T083 [US4] tests/e2e/product-us4.spec.ts を作成 (AC-1〜AC-3)。`run_in_background: true` で実行
- [ ] T084 [US4] 帰結カバレッジ照合 — 全テストファイルを Read し expect() 一覧から照合テーブルを出力。未カバーの帰結はテスト追記
- [ ] T085 [P] [US4] pnpm test:unit:only tests/unit/domains/product/us4/ を実行し FAIL 確認
- [ ] T086 [P] [US4] pnpm test:integration:only tests/integration/domains/product/us4/ を実行し FAIL 確認
- [ ] T087 [US4] pnpm test:e2e:red tests/e2e/product-us4.spec.ts を Bash の `run_in_background: true` で実行し完了通知後 FAIL 確認。禁止: パイプ、nohup、&
- [ ] T088 [US4] pnpm red:lint tests/unit/domains/product/us4/ tests/integration/domains/product/us4/ tests/e2e/product-us4.spec.ts を実行し exit 0 確認

### Green

- [ ] T089 [US4] src/domains/product/api/index.ts の deleteProduct を実装 (FR-010)。productWriteRepository で削除、存在しない ID で NotFoundError
- [ ] T090 [US4] src/domains/product/ui/index.tsx の AdminProductList に削除機能を追加 (FR-010)。削除ボタン（Button variant=danger）+ ConfirmDialog 連携
- [ ] T091 [US4] src/app/api/admin/products/[id]/route.ts の DELETE を実装
- [ ] T092 [US4] pnpm test:unit:only tests/unit/domains/product/us4/ を実行し PASS 確認
- [ ] T093 [US4] pnpm test:integration:only tests/integration/domains/product/us4/ を実行し PASS 確認
- [ ] T094 [US4] pnpm test:e2e:green tests/e2e/product-us4.spec.ts を Bash の `run_in_background: true` で実行し完了通知後 PASS 確認。禁止: パイプ、nohup、&
- [ ] T095 [US4] pnpm green:lint src/domains/ tests/unit/domains/product/us4/ tests/integration/domains/product/us4/ tests/e2e/product-us4.spec.ts を実行し exit 0 確認

### Refactor

- [ ] T096 [US4] Green で変更した全ファイルを Read しレビュー。リファクタリング実施（当該ストーリーのみ）
- [ ] T097 [US4] コード変更ありの場合: 全テスト（単体・統合・E2E）を実行し PASS 確認。E2E: pnpm test:e2e:green tests/e2e/product-us4.spec.ts を `run_in_background: true` で実行。変更なしの場合: スキップ

**チェックポイント**: 管理者が商品の CRUD 全操作とステータス管理を行える。全ユーザーストーリー完了

---

## フェーズ 7: ポリッシュ & 横断的検証

**目的**: 全ユーザーストーリー完了後の全件リグレッション確認

- [ ] T098 pnpm typecheck を実行し exit 0 確認
- [ ] T099 pnpm lint を実行し exit 0 確認
- [ ] T100 pnpm test:unit --coverage を実行し PASS 確認。カバレッジ 80% 未満は失敗
- [ ] T101 pnpm test:integration を実行し PASS 確認
- [ ] T102 pnpm test:e2e:full を Bash の `run_in_background: true` で実行し完了通知後 PASS 確認。禁止: パイプ、nohup、&

---

## 依存関係と実行順序

### フェーズ依存関係

- **フェーズ 1（セットアップ）**: 依存なし — 即開始可能
- **フェーズ 2（基盤整備）**: フェーズ 1 完了後 — 全ユーザーストーリーをブロック
- **フェーズ 2b（スキャフォールディング）**: フェーズ 2 完了後 — scaffold:lint PASS がゲート
- **フェーズ 3〜6（ユーザーストーリー）**: フェーズ 2b 完了後、優先度順に実行（P1 → P2 → P3 → P4）
- **フェーズ 7（ポリッシュ）**: 全ユーザーストーリー完了後

### ユーザーストーリー依存関係

- **US1（P1）**: フェーズ 2b 完了後に開始可能。他ストーリーへの依存なし
- **US2（P2）**: US1 完了後に開始（AdminProductList の「新規登録」ボタン遷移先が必要）
- **US3（P3）**: US2 完了後に開始（AdminProductForm を編集モードで再利用）
- **US4（P4）**: US1 完了後に開始可能（AdminProductList に削除機能を追加）

### 並列実行の機会

- T003 / T004: contracts の catalog.ts リファクタリングと product.ts 新規作成
- T007 / T008: catalog API Route の POST 削除と PUT/DELETE 削除
- 各 US の Red フェーズ: Unit / Integration テスト作成・実行は [P]
- US2 と US4 は US1 完了後に並列実行可能（異なる機能を追加）

---

## 実装戦略

### MVP ファースト（US1 のみ）

1. フェーズ 1: セットアップ完了
2. フェーズ 2: CQRS リファクタリング完了
3. フェーズ 2b: スキャフォールディング完了
4. フェーズ 3: US1（一覧 + ステータス変更）完了
5. **検証**: 管理者で商品一覧の閲覧とステータス変更が動作すること

### インクリメンタルデリバリー

1. US1 完了 → 一覧・ステータス変更（MVP）
2. US2 完了 → 商品登録追加
3. US3 完了 → 商品編集追加
4. US4 完了 → 商品削除追加（全 CRUD 完成）
5. フェーズ 7 → 全件リグレッション確認

---

## 備考

- [P] タスク = 異なるファイル、依存なし
- [Story] ラベル = 特定のユーザーストーリーへの追跡性
- 各ストーリーは独立して完了・テスト可能
- テストは実装前に作成して FAIL を確認
- 各チェックポイントで独立検証可能
