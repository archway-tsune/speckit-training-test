---
description: Execute the implementation plan by processing and executing all tasks
  defined in tasks.md
---


<!-- Source: ec-site-arch -->
**IMPORTANT: Do not output internal thinking, analysis, or reasoning process. Output only actionable content: actions being performed, results, and status updates.**

## User Input

```text
$ARGUMENTS
```

You **MUST** consider the user input before proceeding (if not empty).

## Pre-Execution Checks

**Check for extension hooks (before implementation)**:
- Check if `.specify/extensions.yml` exists in the project root.
- If it exists, read it and look for entries under the `hooks.before_implement` key
- If the YAML cannot be parsed or is invalid, skip hook checking silently and continue normally
- Filter out hooks where `enabled` is explicitly `false`. Treat hooks without an `enabled` field as enabled by default.
- For each remaining hook, do **not** attempt to interpret or evaluate hook `condition` expressions:
  - If the hook has no `condition` field, or it is null/empty, treat the hook as executable
  - If the hook defines a non-empty `condition`, skip the hook and leave condition evaluation to the HookExecutor implementation
- For each executable hook, output the following based on its `optional` flag:
  - **Optional hook** (`optional: true`):
    ```
    ## Extension Hooks

    **Optional Pre-Hook**: {extension}
    Command: `/{command}`
    Description: {description}

    Prompt: {prompt}
    To execute: `/{command}`
    ```
  - **Mandatory hook** (`optional: false`):
    ```
    ## Extension Hooks

    **Automatic Pre-Hook**: {extension}
    Executing: `/{command}`
    EXECUTE_COMMAND: {command}

    Wait for the result of the hook command before proceeding to the Outline.
    ```
- If no hooks are registered or `.specify/extensions.yml` does not exist, skip silently

## Outline

1. Run `.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireTasks -IncludeTasks` from repo root and parse FEATURE_DIR and AVAILABLE_DOCS list. All paths must be absolute. For single quotes in args like "I'm Groot", use escape syntax: e.g 'I'\''m Groot' (or double-quote if possible: "I'm Groot").

2. **Check checklists status** (if FEATURE_DIR/checklists/ exists):
   - Scan all checklist files in the checklists/ directory
   - For each checklist, count:
     - Total items: All lines matching `- [ ]` or `- [X]` or `- [x]`
     - Completed items: Lines matching `- [X]` or `- [x]`
     - Incomplete items: Lines matching `- [ ]`
   - Create a status table:

     ```text
     | Checklist | Total | Completed | Incomplete | Status |
     |-----------|-------|-----------|------------|--------|
     | ux.md     | 12    | 12        | 0          | ✓ PASS |
     | test.md   | 8     | 5         | 3          | ✗ FAIL |
     | security.md | 6   | 6         | 0          | ✓ PASS |
     ```

   - Calculate overall status:
     - **PASS**: All checklists have 0 incomplete items
     - **FAIL**: One or more checklists have incomplete items

   - **If any checklist is incomplete**:
     - Display the table with incomplete item counts
     - **STOP** and ask: "Some checklists are incomplete. Do you want to proceed with implementation anyway? (yes/no)"
     - Wait for user response before continuing
     - If user says "no" or "wait" or "stop", halt execution
     - If user says "yes" or "proceed" or "continue", proceed to step 3

   - **If all checklists are complete**:
     - Display the table showing all checklists passed
     - Automatically proceed to step 3

3. Load and analyze the implementation context:
   - **REQUIRED**: Read tasks.md for the complete task list and execution plan
   - **REQUIRED**: Read plan.md for tech stack, architecture, and file structure
   - **IF EXISTS**: Read data-model.md for entities and relationships
   - **IF EXISTS**: Read contracts/ for API specifications and test requirements
   - **IF EXISTS**: Read research.md for technical decisions and constraints
   - **IF EXISTS**: Read quickstart.md for integration scenarios

4. **Project Setup Verification**:
   - **REQUIRED**: Create/verify ignore files based on actual project setup:

   **Detection & Creation Logic**:
   - Check if the following command succeeds to determine if the repository is a git repo (create/verify .gitignore if so):

     ```sh
     git rev-parse --git-dir 2>/dev/null
     ```

   - Check if Dockerfile* exists or Docker in plan.md → create/verify .dockerignore
   - Check if .eslintrc* exists → create/verify .eslintignore
   - Check if eslint.config.* exists → ensure the config's `ignores` entries cover required patterns
   - Check if .prettierrc* exists → create/verify .prettierignore
   - Check if .npmrc or package.json exists → create/verify .npmignore (if publishing)
   - Check if terraform files (*.tf) exist → create/verify .terraformignore
   - Check if .helmignore needed (helm charts present) → create/verify .helmignore

   **If ignore file already exists**: Verify it contains essential patterns, append missing critical patterns only
   **If ignore file missing**: Create with full pattern set for detected technology

   **Common Patterns by Technology** (from plan.md tech stack):
   - **Node.js/JavaScript/TypeScript**: `node_modules/`, `dist/`, `build/`, `*.log`, `.env*`
   - **Python**: `__pycache__/`, `*.pyc`, `.venv/`, `venv/`, `dist/`, `*.egg-info/`
   - **Java**: `target/`, `*.class`, `*.jar`, `.gradle/`, `build/`
   - **C#/.NET**: `bin/`, `obj/`, `*.user`, `*.suo`, `packages/`
   - **Go**: `*.exe`, `*.test`, `vendor/`, `*.out`
   - **Ruby**: `.bundle/`, `log/`, `tmp/`, `*.gem`, `vendor/bundle/`
   - **PHP**: `vendor/`, `*.log`, `*.cache`, `*.env`
   - **Rust**: `target/`, `debug/`, `release/`, `*.rs.bk`, `*.rlib`, `*.prof*`, `.idea/`, `*.log`, `.env*`
   - **Kotlin**: `build/`, `out/`, `.gradle/`, `.idea/`, `*.class`, `*.jar`, `*.iml`, `*.log`, `.env*`
   - **C++**: `build/`, `bin/`, `obj/`, `out/`, `*.o`, `*.so`, `*.a`, `*.exe`, `*.dll`, `.idea/`, `*.log`, `.env*`
   - **C**: `build/`, `bin/`, `obj/`, `out/`, `*.o`, `*.a`, `*.so`, `*.exe`, `*.dll`, `autom4te.cache/`, `config.status`, `config.log`, `.idea/`, `*.log`, `.env*`
   - **Swift**: `.build/`, `DerivedData/`, `*.swiftpm/`, `Packages/`
   - **R**: `.Rproj.user/`, `.Rhistory`, `.RData`, `.Ruserdata`, `*.Rproj`, `packrat/`, `renv/`
   - **Universal**: `.DS_Store`, `Thumbs.db`, `*.tmp`, `*.swp`, `.vscode/`, `.idea/`

   **Tool-Specific Patterns**:
   - **Docker**: `node_modules/`, `.git/`, `Dockerfile*`, `.dockerignore`, `*.log*`, `.env*`, `coverage/`
   - **ESLint**: `node_modules/`, `dist/`, `build/`, `coverage/`, `*.min.js`
   - **Prettier**: `node_modules/`, `dist/`, `build/`, `coverage/`, `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`
   - **Terraform**: `.terraform/`, `*.tfstate*`, `*.tfvars`, `.terraform.lock.hcl`
   - **Kubernetes/k8s**: `*.secret.yaml`, `secrets/`, `.kube/`, `kubeconfig*`, `*.key`, `*.crt`

5. Parse tasks.md structure and extract:
   - **Task phases**: Setup, Tests, Core, Integration, Polish
   - **Task dependencies**: Sequential vs parallel execution rules
   - **Task details**: ID, description, file paths, parallel markers [P]
   - **Execution flow**: Order and dependency requirements

6. Execute implementation following the task plan:
   - **⚠️ ゲート原則（全ゲート共通・非交渉）**: 各ゲート（scaffold:lint / Red-1 / Red-2 / Red-3 / Green 完了 / green:lint）はブロッキングチェックポイントである。ゲート条件の確認が完了するまで次の作業に着手してはならない。バックグラウンド実行の完了待ち中も同様。「結果的に条件を満たしていた」は免責理由にならない。
   - **⚠️ アーキテクチャ保護（非交渉・最優先）**: 以下は変更禁止（TS エラーは実装側で対処）:
     - `src/samples/`, `src/foundation/`, `src/templates/`, `src/components/`, `tests/unit/templates/` — 凍結。import のみ許可。templates は `@/contracts/` import 禁止
     - `src/app/(buyer)/layout.tsx` — 構造変更禁止。ナビリンクは `nav.ts` で管理
   - **⚠️ スコープ外実装禁止（非交渉）**: `contracts/` に定義のない props・関数・エンドポイントを `src/domains/` または `src/app/` に実装することは禁止。Phase 2b（スキャフォールディング）でも `contracts/` に存在しない props をスタブに含めないこと。「自然にあるべき」「次フェーズで必要になる」という判断で先行実装しない。`spec.md` の AC・FR に対応する `contracts/` の型定義が根拠のない実装はすべてスコープ外とみなす。
   - **⚠️ ドメイン UI 制約（非交渉）**: `src/domains/*/ui/` では `window.confirm/alert/prompt` 禁止（`@/components/feedback` の ConfirmDialog 等を使用）、`useRouter`/`next/link` 禁止（コールバック props 注入）。テスト FAIL は設計見直しのシグナル
   - **Test commands**: `.github/workflows/ci.yml` のジョブ定義を参照
   - **Phase 2b（スキャフォールディング）**: plan.md と `src/contracts/` に基づきスタブ生成:
     - ユースケース関数・ドメイン UI: `throw new NotImplementedError("名前")`（JSX 返却禁止）
     - page.tsx: 既存はコンテナラッパー維持。新規は `<div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"><Component /></div>` 形式。`useFetch` の結果は `<DataView>` でラップし、`children` render prop 内でドメイン UI コンポーネントを呼ぶこと。`loadingMessage`/`emptyMessage`/`emptyCheck` を適切に設定すること
     - **page.tsx の 3 パターン**（新規ページは以下のいずれかに従うこと）:
       1. **データ表示ページ**: `useFetch` + `<DataView>` + ドメイン UI コンポーネント（render prop）。参照: `src/app/(samples)/sample/(buyer)/catalog/page.tsx`
       2. **編集/アクションフォームページ**: `useFetch` + `<DataView>` + インラインフォーム（`useFormSubmit` 併用可）。参照: `src/app/(samples)/sample/(buyer)/cart/page.tsx`
       3. **作成フォームページ**: `useFormSubmit` + インラインフォーム（`useFetch` / `DataView` 不要）。参照: `src/app/(samples)/sample/admin/products/new/page.tsx`
     - **nav.ts エントリ追加（必須）**: 新規トップレベルページ（`src/app/(buyer)/<domain>/page.tsx` または `src/app/admin/<domain>/page.tsx`）を作成した場合、対応する `nav.ts`（`src/app/(buyer)/nav.ts` または `src/app/admin/nav.ts`）にナビゲーションエントリを追加すること。`pnpm scaffold:lint` が nav.ts エントリの欠落を検出する
     - Props 型は `src/contracts/` から導出（Props なし禁止）。**ドメイン UI の props はエンティティ型（output の中身）を使う。`useFetch` は page.tsx のみ（UI コンポーネント内禁止）**
     - 静的 `import` のみ（`require()`/動的 import 禁止）。未使用 import 禁止。`NotImplementedError` パスは既存から検出
     - **共通モジュール活用（必須手順）**:
       1. `.specify/architecture.md` を Read し、Barrel Exports（import 参照）・Test IDs（testid + 要素種類 + コンポーネント）・Hooks・Seed Data・Pages・Domain UI Mapping（ドメインUI→ページURL）・Custom Events・Auth Matrix（認証要件）・Contracts（ユースケース + Key Fields）を把握する。使用するコンポーネントのソースパスを特定する
       2. `src/app/(samples)/sample/api/` 配下の対応サンプル API Route を Read し、`createRouteHandler()` の使用パターンを把握する
       3. API Route スタブは `createRouteHandler()` で生成すること（手書き try-catch 禁止。Step 2 のサンプルに従う）
       4. ドメインスタブ（ユースケース関数・UI）の先頭に `// @see barrel: [モジュール一覧] (@/components)` コメントを付与。バレルの全エクスポートをそのまま列挙する（判断で除外しない）
       5. 共通モジュールが存在する機能のインライン再実装は禁止（必ず barrel から import）
     - **Phase 2b 完了検証（必須）**: スキャフォールディング完了後、Phase 3（Red テスト作成）へ進む前に `pnpm scaffold:lint` を実行し exit 0 を確認すること。lint 失敗時はエラーメッセージに従いスキャフォールドを修正してから再実行する。lint PASS なしに Phase 3 進行は禁止
   - **⚠ テスト品質ルール（最優先・`pnpm red:lint` で検証）**:
     - **全テスト共通 禁止（P1〜P7）**: `toThrow(NotImplementedError)`, `toThrow(/未実装/)`, 引数なし `toThrow()`, テスト名「未実装」, `it.todo()`/`it.skip()`, `if` 内 `expect`, 独自テストデータ発明
     - **単体・統合（R1〜R2）**: `beforeEach` 必須（R1）、`@/contracts/` or `@/domains/` import 必須（R2）。テストデータは契約型準拠・シードデータ一致
     - **E2E（E1〜E4）**: `page.goto()` → `waitForLoadState('networkidle')` 必須（E1）、`waitForTimeout()` 禁止（E2）、`expect(page).toHaveURL()` 等に `{ timeout: 0 | 5000 }` 必須（E3、`expect(page.locator(...))` は対象外）、`page.request` による API 直接呼び出し禁止（E4）。待機: router.push → networkidle / SPA 状態変化 → `{ timeout: 5000 }`。タイムアウト対処: (1) `waitFor({ state: 'visible' })` 追加 → (2) globalSetup でルートウォームアップ済みを確認 → (3) timeout 延長
     - **ルール抑制**: `// red-lint-disable <ruleId> — <理由>` を直前行に記載（技術的理由必須）
     - **AC Then 完全対応**: Red セクションの「AC Then 節分解テーブル出力」ステップで全帰結を列挙し、アサーション化すること（中間状態確認のみでは不完結）
   - **⚠️ 診断原則（非交渉・全テスト共通）**: テスト失敗時、追加コマンドを実行する前にエラー出力を最後まで読み根本原因を特定すること。エラー出力のみで原因が特定できる場合は追加コマンド禁止。仮説が立った時点で即座に修正に着手すること。**E2E 失敗時**: (1) ターミナルのサマリーで PASS/FAIL を確認 → (2) `test-results/e2e-run.log` を Read して詳細エラー出力を確認 → (3) `test-results/` 配下の該当ディレクトリの `error-context.md`（ページスナップショット）と `test-failed-*.png`（スクリーンショット）を Read し、失敗原因を特定してから修正に着手すること。retry1 ディレクトリには `trace.zip` も生成される
   - **⚠️ E2E 実行手順**: `pnpm test:e2e:red <path>` または `pnpm test:e2e:green <path>` を Bash ツールの `run_in_background: true` で実行し完了通知を待つ。サーバー起動・プロセス掃除は自動。1回のみ・再実行禁止。**禁止: `| tail`・`| head`・`| grep` 等のパイプ、`2>&1`、`nohup`、`&`**。**完了判定**: ターミナル出力に `========== E2E テスト結果サマリー ==========` が表示されたら実行完了。「結果: ✅ PASS」または「結果: ❌ FAIL」で成否を判断すること。ログファイルの存在で完了判定しない
   - **Red**: **⚠️ 実装の有無に関わらず Red フェーズの全手順（Then 節分解・テスト作成・テスト実行）は省略不可。実装済みでテストが PASS する場合は FAIL 不要だが、テスト実行自体は必須。**
     - **⚠️ AC Then 節分解テーブル出力（テスト作成前に必須・ブロッキング）**:
       - テストコードを書く前に、対象 US の全 AC の Then 節を分解し以下のテーブルを出力する。テーブル出力なしにテスト作成禁止
       - 複合 Then 節（「A かつ B」等）は個別の帰結に分解。単一帰結でもテーブル必須
       ```
       ### AC Then 節分解
       | AC | Then 節 | 帰結 | アサーション対象 |
       |----|---------|------|----------------|
       | AC-1 | ... | (1) ... | ... |
       | | | (2) ... | ... |
       ```
       - **アサーション対象の品質基準**: **ユーザーが観測可能な状態変化**で記述する（表示内容・URL・データの差異）。内部メカニズム（コールバック呼び出し・関数の引数）で止めない
       - 例: 帰結「ページ送りで次の商品を閲覧できる」→ NG: `onPageChange(2)` が呼ばれる → OK: 2ページ目の商品が表示され1ページ目と異なる
     - **⚠️ 帰結カバレッジ照合（Unit・Integration・E2E 全テスト作成後・テスト実行前に必須）**:
       - Unit・Integration・E2E の**全テストコードが作成済み**の状態で実施する。E2E 未作成の状態で照合を完了としない
       - 照合なしにテスト実行を禁止する
       - **⚠️ 照合前の必須手順**: テーブル記入前に Unit・Integration・E2E の全テストファイルを Read し、各ファイルの `expect()` 文一覧を手元に持つこと。記憶や推測での記入は禁止
       - 以下のテーブルを出力し、各セルに **`expect()` アサーションの要約** を記入する（例: `cards.count >= 1`、`text contains '¥1,000'`）。除外理由は短く書く（例: `—（UIリダイレクト）`）
       - **テーブル書式**: セパレータ行（`|---|`）のダッシュ数をデータ列の最大幅に合わせてパディングすること。最小幅セパレータ（`|----|`）とデータ行の幅が大幅に乖離するとレンダリングが崩れる
       ```
       | AC | 帰結 | Unit | Integration | E2E |
       |----|------|------|-------------|-----|
       ```
       - **⚠️ セルに書ける内容は3種類のみ**:
         1. `expect()` の要約 + ファイル名:行番号（例: `getByText('10') (ui:63)`）
         2. `—（理由）` — **そのテストレベルの技術的制約**でカバー不可の場合のみ（例: `—（UIリダイレクト）`、`—（UIに非表示）`）。「他レベルでカバー済み」「Unit で検証済み」等の冗長性理由は不可——E2E で検証可能なら E2E でも検証すること
         3. 空欄 — 未カバーを意味する（FAIL 扱い。テスト追記が必要）
       - **それ以外の記述は禁止**: 「間接確認」「既存機能で対応」「コンポーネント側で保証」「〜に含まれる」等を書いた時点でテーブル不合格。テスト追記して `expect()` 要約に書き換えるか、カバー不要なら `—（理由）` にする
       - **判定基準**: 各帰結が少なくとも1列で種類1（`expect()` 要約）を持つこと。全列が種類2・3のみの帰結は FAIL——テスト追記が必須
       - **⚠️ 逆引き検証**: テーブル完成後、種類1の各セルについて該当ファイルの該当行に `expect()` が実在することを確認。特定できないセルは FAIL
       - **⚠️ 意味的関連性**: `expect()` が実在しても、その帰結を実際に検証していなければ FAIL。例: 帰結「バリデーションエラーが表示される」に `toHaveURL(同じページ)` を貼るのは不可——URL不変はエラー表示の証拠にならない。帰結「商品は作成されない」に `toHaveURL` を貼るのも不可——ページ遷移と未作成は別の事象。セルの `expect()` が帰結の状態変化を直接検証しているか自問すること
     - **当該 US のテストのみ作成する。** contracts/spec + `.specify/architecture.md` からテスト設計導出。architecture.md の Test IDs テーブルで testid・要素種類・コンポーネントを確認、Seed Data でシードデータを確認、Domain UI Mapping でテスト対象 URL を確認、Auth Matrix で認証要件を確認し、テスト対象コンポーネントソースのみ Read する。単体: Given-When-Then + `vi.fn()`、統合: Schema.parse() 契約検証、E2E: `src/app/` ページ・UI・シードデータ Read 後作成。仕様ベース、UI はリンク href も検証。禁止パターンゼロ確認後テスト実行、exit code で FAIL 確認（grep/sed 禁止）。**バレルコンポーネント使用時はソースを Read して DOM・testid を確認してからテストを書くこと（想定禁止。architecture.md はインデックスであり、ソース Read の代替ではない）。** **⚠️ E2E ナビリンク検証（必須）**: 新規トップレベルページを持つドメインの E2E テストでは、ヘッダーナビゲーションに当該ページへのリンク（`a[href="/<domain>"]` 等）が存在することを検証するアサーションを必ず含めること。ナビリンクの欠落はユーザーがページにアクセスできない致命的な問題であり、E2E でのみ検出可能。
     - **Red-1 単体・統合**: `tests/unit/domains/<domain>/us<N>/`・`tests/integration/domains/<domain>/us<N>/` に作成。Red: `pnpm test:unit:only tests/unit/domains/対象/us<N>/`・`pnpm test:integration:only tests/integration/domains/対象/us<N>/`（`--bail` 禁止。全テストの失敗を確認すること）
     - **Red-2 E2E（独立ゲート）**: `tests/e2e/<domain>-us<N>.spec.ts`（例: `catalog-browse-us1.spec.ts`）。Then 節分解テーブルの全帰結を E2E でも検証すること。`pnpm test:e2e:red tests/e2e/<domain>-us<N>.spec.ts` を実行し exit code 非ゼロを確認すること。**⚠️ E2E Red ゲート（必須・ブロッキング）**: E2E テスト実行完了と FAIL 確認なしに Green 進行は禁止。バックグラウンド実行中であっても、完了通知を受け取り結果を確認するまで他フェーズの作業を開始してはならない。Red-1 の確認とは独立したゲート。
     - **Red-3 品質 lint（独立ゲート）**: Red-1・Red-2 完了後に `pnpm red:lint tests/unit/domains/<domain>/us<N>/ tests/integration/domains/<domain>/us<N>/ tests/e2e/<domain>-us<N>.spec.ts` を実行し exit code 0 を確認すること。lint 失敗時はエラーメッセージに従いテストコードを修正してから再実行する。**⚠️ Red lint ゲート（必須）**: この確認なしに Green 進行は禁止。
   - **Green**: `tests/` を実装に合わせて緩めることは禁止。仕様・AC に照らしてテスト自体が誤っている場合は修正する。`src/` のみ変更し全テスト（単体・統合・E2E）PASS。E2E: `pnpm test:e2e:green tests/e2e/<domain>-us<N>.spec.ts`。**⚠️ Green 完了ゲート（必須）**: 全テスト PASS 後、`pnpm green:lint src/domains/ tests/unit/domains/<domain>/us<N>/ tests/integration/domains/<domain>/us<N>/ tests/e2e/<domain>-us<N>.spec.ts` を実行し exit 0 を確認すること（domain:lint + red:lint を一括実行）。lint 失敗時はエラーメッセージに従い実装コード・テストコードを修正してから再実行する。green:lint PASS なしに Refactor 進行は禁止
   - **Refactor**: Green の全変更ファイルを Read しレビュー → リファクタリング（当該ストーリーのみ） → **コード変更あり**: 全テスト（単体・統合・E2E）をシェル実行して PASS 確認。E2E: `pnpm test:e2e:green tests/e2e/<domain>-us<N>.spec.ts`。**コード変更なし**（Refactor フェーズ中に Edit/Write で `src/` または `tests/` 配下を変更しなかった場合）: テストスキップ（Green ゲートで PASS 確認済みのため）、その旨を報告して次へ進む

7. **テスト実行スコープ**: Red/Green/Refactor はストーリー単位のテストのみ。Final Phase で全件リグレッション確認（`pnpm test:unit --coverage`・`pnpm test:integration`・`pnpm test:e2e:full`）を実行。カバレッジ 80% 未満は失敗。サンプルテスト（`pnpm test:*:samples`）は実行しない

8. **進捗**: 各タスク完了後に報告。[P] 以外の失敗で Halt。**⚠️ tasks.md 更新ゲート（非交渉・最優先）**: 各フェーズ（Red/Green/Refactor）完了後、次フェーズへ進む前に必ず Edit ツールで tasks.md の該当タスクチェックボックスを `[X]` に更新すること。**`[X]` 書き込みなしに次フェーズへの進行を禁止する。** テスト確認のみでは完了とみなさない。manage_todo_list / TodoWrite の更新だけでは完了とみなさない。tasks.md への Edit が完了して初めてフェーズ完了とみなす。

9. **完了確認**: 全タスク・仕様適合・テスト PASS を確認し最終サマリーを報告

> tasks.md が不完全な場合は `/speckit.tasks` を先に実行すること

10. **Check for extension hooks**: After completion validation, check if `.specify/extensions.yml` exists in the project root.
    - If it exists, read it and look for entries under the `hooks.after_implement` key
    - If the YAML cannot be parsed or is invalid, skip hook checking silently and continue normally
    - Filter out hooks where `enabled` is explicitly `false`. Treat hooks without an `enabled` field as enabled by default.
    - For each remaining hook, do **not** attempt to interpret or evaluate hook `condition` expressions:
      - If the hook has no `condition` field, or it is null/empty, treat the hook as executable
      - If the hook defines a non-empty `condition`, skip the hook and leave condition evaluation to the HookExecutor implementation
    - For each executable hook, output the following based on its `optional` flag:
      - **Optional hook** (`optional: true`):
        ```
        ## Extension Hooks

        **Optional Hook**: {extension}
        Command: `/{command}`
        Description: {description}

        Prompt: {prompt}
        To execute: `/{command}`
        ```
      - **Mandatory hook** (`optional: false`):
        ```
        ## Extension Hooks

        **Automatic Hook**: {extension}
        Executing: `/{command}`
        EXECUTE_COMMAND: {command}
        ```
    - If no hooks are registered or `.specify/extensions.yml` does not exist, skip silently