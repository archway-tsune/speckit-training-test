---
description: Generate an actionable, dependency-ordered tasks.md for the feature based
  on available design artifacts.
handoffs:
- label: Analyze For Consistency
  agent: speckit.analyze
  prompt: Run a project analysis for consistency
  send: true
- label: Implement Project
  agent: speckit.implement
  prompt: Start the implementation in phases
  send: true
---


<!-- Source: ec-site-arch -->
**IMPORTANT: Do not output internal thinking, analysis, or reasoning process. Output only actionable content: actions being performed, results, and status updates.**

## Pre-Execution Checks

**Check for extension hooks (before tasks generation)**:
- Check if `.specify/extensions.yml` exists in the project root.
- If it exists, read it and look for entries under the `hooks.before_tasks` key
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

## User Input

```text
$ARGUMENTS
```

You **MUST** consider the user input before proceeding (if not empty).

**Output Language Rule**: 出力はすべて日本語。テンプレート見出しも翻訳する。フォーマットトークン（`[P]`, `[US1]`, `T001`）、コード参照、ファイルパスは英語のまま維持する。
例: "## Phase 1: Setup (Shared Infrastructure)" → "## フェーズ 1: セットアップ（共有インフラ）"

## Outline

1. **Setup**: Run `.specify/scripts/powershell/check-prerequisites.ps1 -Json` from repo root and parse FEATURE_DIR and AVAILABLE_DOCS list. All paths must be absolute. For single quotes in args like "I'm Groot", use escape syntax: e.g 'I'\''m Groot' (or double-quote if possible: "I'm Groot").

2. **Load design documents**: Read from FEATURE_DIR:
   - **Required**: plan.md (tech stack, libraries, structure), spec.md (user stories with priorities)
   - **Optional**: data-model.md (entities), contracts/ (API endpoints), research.md (decisions), quickstart.md (test scenarios)
   - Note: Not all projects have all documents. Generate tasks based on what's available.

3. **Execute task generation workflow**:
   - Load plan.md (tech stack, structure) + spec.md (user stories, priorities)
   - If exists: data-model.md (entities→stories), contracts/ (endpoints→stories), research.md (decisions→setup)
   - Generate tasks organized by user story (see Task Generation Rules), dependency graph, parallel examples
   - Validate: each story independently testable. **AC カバレッジ**: Then 句→検証ポイント分解、テスト責務先明記。「既存で対応済み」AC にも E2E 割当。**AC→テスト作成 1:1**: 各 AC を「テスト作成」タスクに割り当てる（「実行のみ」禁止）。責務レイヤーが異なる AC は別タスクにする

4. **Generate tasks.md**: Use `.specify/templates/tasks-template.md` as structure. Feature name from plan.md. Phase 1 (Setup) → Phase 2 (Foundational) → Phase 3+ (User Stories in priority order, each with story goal/test criteria/implementation tasks) → Final Phase (Polish). All tasks follow checklist format. Include dependencies, parallel examples, implementation strategy (MVP first).

5. **Report**: Output path to generated tasks.md and summary:
   - Total task count
   - Task count per user story
   - Parallel opportunities identified
   - Independent test criteria for each story
   - Suggested MVP scope (typically just User Story 1)
   - Format validation: Confirm ALL tasks follow the checklist format (checkbox, ID, labels, file paths)

6. **Check for extension hooks**: After tasks.md is generated, check if `.specify/extensions.yml` exists in the project root.
   - If it exists, read it and look for entries under the `hooks.after_tasks` key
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

Context for task generation:

The tasks.md should be immediately executable - each task must be specific enough that an LLM can complete it without additional context.

## Task Generation Rules

**CRITICAL**: Tasks MUST be organized by user story to enable independent implementation and testing.

**TDD is MANDATORY**: Each user story phase MUST follow the Red → Green → Refactor workflow:

1. **Red（テスト作成）**: **⚠️ 実装の有無に関わらず Red フェーズの全手順（Then 節分解・テスト作成・テスト実行）は省略不可。実装済みでテストが PASS する場合は FAIL 不要だが、テスト実行自体は必須。** テストを書く前に対象 US の全 AC の Then 節を分解し、以下のテーブルを出力すること（テーブル出力なしにテストコード作成を禁止する）:
   ```
   | AC | Then 節 | 帰結 | アサーション対象 |
   |----|---------|------|----------------|
   | AC-1 | ... | (1) ... | ... |
   ```
   - 複合 Then 節（「A かつ B」等）は個別の帰結に分解。単一帰結でもテーブル必須
   - **アサーション対象の品質基準**: **ユーザーが観測可能な状態変化**で記述する（表示内容・URL・データの差異）。内部メカニズム（コールバック呼び出し・関数の引数）で止めない
   - 例: 帰結「ページ送りで次の商品を閲覧できる」→ NG: `onPageChange(2)` が呼ばれる → OK: 2ページ目の商品が表示され1ページ目と異なる
   - **帰結カバレッジ照合（Unit・Integration・E2E 全テスト作成後・テスト実行前に必須）**: 照合タスクは E2E テスト作成タスクの**後**に配置すること。E2E 未作成の状態で照合を完了としない。未カバーの帰結はテスト追記してから実行
   - **⚠️ 照合前の必須手順**: テーブル記入前に全テストファイルを Read し `expect()` 文一覧を手元に持つこと。記憶や推測での記入は禁止
   - **⚠️ セルに書ける内容は3種類のみ**: (1) `expect()` 要約 + ファイル名:行番号、(2) `—（理由）` **そのテストレベルの技術的制約**でカバー不可の場合のみ（「他レベルでカバー済み」は不可——検証可能なら検証する）、(3) 空欄（FAIL・テスト追記必要）。それ以外（「間接確認」「既存で対応」「〜に含まれる」等）を書いた時点でテーブル不合格
   - **⚠️ 判定基準**: 各帰結が少なくとも1列で種類(1)を持つこと。全列が(2)・(3)のみは FAIL
   - **⚠️ 逆引き検証**: 種類(1)の各セルについて該当ファイルの該当行に `expect()` が実在すること。特定できないセルは FAIL
   - **⚠️ 意味的関連性**: `expect()` が実在しても帰結を直接検証していなければ FAIL。例: 帰結「エラー表示」に `toHaveURL(同じページ)` は不可、帰結「未作成」に `toHaveURL` は不可——帰結の状態変化を直接検証する `expect()` のみ有効
   - **当該 US のテストのみ作成する。** シェル実行して FAIL を確認（失敗理由は未実装のみ許可）。単体・統合: `tests/unit/domains/<domain>/us<N>/`・`tests/integration/domains/<domain>/us<N>/` に作成。Red: `pnpm test:unit:only tests/unit/domains/対象/us<N>/`・`pnpm test:integration:only tests/integration/domains/対象/us<N>/`（`--bail` 禁止。全テストの失敗を確認すること）。E2E: `tests/e2e/<domain>-us<N>.spec.ts`（例: `catalog-browse-us1.spec.ts`）に作成。ファイル指定で実行（Red: `pnpm test:e2e:red tests/e2e/<domain>-us<N>.spec.ts`、Green: `pnpm test:e2e:green tests/e2e/<domain>-us<N>.spec.ts`）。**E2E 記述パターン**: `page.goto` 直後に `await page.waitForLoadState('networkidle')`、直後の DOM アサーションは `{ timeout: 0 }` で即判定。click 後 URL 遷移・action 後 DOM 変化は `{ timeout: 5000 }`。React 中間遷移状態は `waitForLoadState` 不使用・`{ timeout: 5000 }`。サンプル（`src/samples/tests/e2e/`）を参照。**バレルコンポーネント使用時はソースを Read して DOM・testid を確認してからテストを書くこと（想定禁止）。** **⚠️ E2E ナビリンク検証（必須）**: 新規トップレベルページを持つドメインの E2E テストには、ヘッダーナビゲーションに当該ページへのリンクが存在することを検証するアサーションを必ず含めること。
2. **Green（最小実装）**: テストを実装に合わせて緩めることは禁止。仕様・AC に照らしてテスト自体が誤っている場合は修正する。実装コードで全テスト（単体・統合・E2E）を PASS させる。シェル実行して PASS を確認。E2E はファイル指定で実行
3. **Refactor（改善）**: 当該ストーリーで変更したコードのみリファクタリング → 全テスト（単体・統合・E2E）をシェル実行して PASS 確認。E2E: `pnpm test:e2e:green tests/e2e/<domain>-us<N>.spec.ts`。全件テスト実行は Final Phase のみ

Each user story phase MUST have sub-sections: `### Red`, `### Green`, `### Refactor` with corresponding tasks.

**完了ゲート**（各ゲートは生成する tasks.md にタスクとして必ず含めること）:
- **Phase 2b**: `pnpm scaffold:lint` exit 0 必須（Red 開始前）
- **Red**: `pnpm red:lint <テストパス>` exit 0 必須（Green 開始前）
- **Green**: `pnpm green:lint src/domains/ tests/unit/domains/<domain>/us<N>/ tests/integration/domains/<domain>/us<N>/ tests/e2e/<domain>-us<N>.spec.ts` exit 0 必須（Refactor 開始前）

**Red フェーズ必須タスク**（各 US の Red セクションに独立タスクとして必ず含めること）:
- **Then 節分解**: テスト作成前に対象 US の全 AC の Then 節を分解し帰結テーブルを出力するタスク。テスト作成タスクより前に配置
- **テスト作成**（Unit / Integration / E2E）: テストコードの作成のみ。実行コマンドを含めない
- **帰結カバレッジ照合**: Unit・Integration・E2E の全テスト作成後に照合するタスク。E2E 作成タスクの後に配置
- **テスト実行**（Unit / Integration / E2E）: 帰結カバレッジ照合の後に配置。作成タスクとは別タスクにすること
- **red:lint**: テスト実行タスクの後に配置

**Red セクションのタスク配置順**:
1. Then 節分解 → 2. テスト作成（Unit [P] / Integration [P] / E2E）→ 3. 帰結カバレッジ照合 → 4. テスト実行（Unit [P] / Integration [P] / E2E）→ 5. red:lint

**Red フェーズ共通禁止パターン**（`### Red` 冒頭に1回だけ記載。個別タスクには繰り返さない）:
`⚠️ 禁止: 引数なし toThrow(), 条件付きアサーション(if→expect), it.todo/skip, テスト名「未実装」`

**Scaffolding is MANDATORY**: Phase 2 の末尾に **Phase 2b: スキャフォールディング** を必ず含める。plan.md のプロジェクト構造に基づき、全ユーザーストーリー分のスタブを一括生成する。Red テスト作成の前提条件となる。Phase 2b のタスクには以下を反映:

1. **前準備**（1タスク）: `.specify/architecture.md` を Read し、Barrel Exports（import 参照）・Test IDs（testid + 要素種類 + コンポーネント）・Hooks・Seed Data・Pages・Domain UI Mapping（ドメインUI→ページURL）・Custom Events・Auth Matrix（認証要件）・Contracts（ユースケース + Key Fields）を把握する。該当コンポーネントソースのみ Read。`src/app/(samples)/sample/api/` 対応サンプル Route を Read。フック（`hooks/`）はソースも Read し API を把握。サンプルドメイン UI から使用例も Read
2. **API Route**（ファイルごと1タスク）: 前準備で読んだサンプルに従い `createRouteHandler()` で書き換え（手書き try-catch 禁止）
3. **API ドメインスタブ**（ドメインごと1タスク）: `api/index.ts` に `throw new NotImplementedError()`（JSX 返却禁止）。先頭に `// @see barrel:` コメントを付与すること（前準備で読んだバレルの全エクスポートをそのまま列挙。タスク記述にモジュール名を書かず実行時に Read 結果から生成すること）
4. **UI ドメインスタブ**（ドメインごと1タスク）: `ui/*.tsx` に `throw new NotImplementedError()`（JSX 返却禁止）。先頭に `// @see barrel:` コメントを付与すること（前準備で読んだバレルの全エクスポートをそのまま列挙。タスク記述にモジュール名を書かず実行時に Read 結果から生成すること）
5. **page.tsx**: 既存はコンテナラッパー維持、新規はコンテナ + import 形式
6. **⚠️ nav.ts エントリ追加（必須・独立タスク）**: 新規トップレベルページ（`src/app/(buyer)/<domain>/page.tsx` または `src/app/admin/<domain>/page.tsx`）を作成した場合、**必ず独立したタスクとして** 対応する `nav.ts`（`src/app/(buyer)/nav.ts` または `src/app/admin/nav.ts`）にナビゲーションエントリを追加するタスクを生成すること。page.tsx タスクの付帯作業として記述してはならない。`pnpm scaffold:lint` が nav.ts エントリの欠落を検出するため、このタスクを省略すると Phase 2b 完了ゲートで失敗する

> **Phase 2b 完了ゲート**: 上記すべて完了後 `pnpm scaffold:lint` exit 0 を確認すること。API・UI のバレルコメント欠落、createRouteHandler 未使用、nav.ts エントリ欠落を検出する

### Task Description Brevity (REQUIRED)

タスク記述は **AC/FR 番号参照 + ファイルパス** のみ。テストケースの詳細説明や実装ステップの列挙は省略する（implement フェーズが spec.md/contracts/サンプルから導出する）。**テスト作成とテスト実行は別タスクにする**（作成タスクにコマンドを含めない）。

**例（Red テスト作成）**: `- [ ] T008 [P] [US1] tests/unit/domains/orders/us1/create-order.test.ts を作成 (AC-5, FR-004)。テスト対象: createOrder`

**例（Red E2E 作成）**: `- [ ] T009 [US1] tests/e2e/orders-us1.spec.ts を作成 (AC-5)`

**例（Red テスト実行）**: `- [ ] T012 [US1] pnpm test:unit:only tests/unit/domains/orders/us1/ を実行し FAIL 確認`

**例（Red E2E 実行）**: `- [ ] T013 [US1] pnpm test:e2e:red tests/e2e/orders-us1.spec.ts を実行し FAIL 確認`

**例（Green）**: `- [ ] T018 [US1] src/domains/orders/api/index.ts の createOrder を実装。サンプル参照。pnpm test:unit ... で PASS 確認`

**E2E タスク実行方法（タスク記述に必ず含めること）**: E2E タスク（Red-2 / Green / Final Phase）の記述には `pnpm test:e2e:red <path>` または `pnpm test:e2e:green <path>` を Bash ツールの `run_in_background: true` で実行し完了通知を待つこと（サーバー起動・プロセス掃除は自動）。1回のみ・再実行禁止。**禁止: `| tail`・`| head`・`| grep` 等のパイプ、`2>&1`、`nohup`、`&`**
### Checklist Format (REQUIRED)

Every task MUST strictly follow this format:

```text
- [ ] [TaskID] [P?] [Story?] Description with file path
```

**Format Components**:

1. **Checkbox**: ALWAYS start with `- [ ]` (markdown checkbox)
2. **Task ID**: Sequential number (T001, T002, T003...) in execution order
3. **[P] marker**: Include ONLY if task is parallelizable (different files, no dependencies on incomplete tasks)
4. **[Story] label**: REQUIRED for user story phase tasks only
   - Format: [US1], [US2], [US3], etc. (maps to user stories from spec.md)
   - Setup phase: NO story label
   - Foundational phase: NO story label
   - User Story phases: MUST have story label
   - Polish phase: NO story label
5. **Description**: Clear action with exact file path

**Examples**:

- ✅ CORRECT: `- [ ] T001 Create project structure per implementation plan`
- ✅ CORRECT: `- [ ] T005 [P] Implement authentication middleware in src/middleware/auth.py`
- ✅ CORRECT: `- [ ] T012 [P] [US1] Create User model in src/models/user.py`
- ✅ CORRECT: `- [ ] T014 [US1] Implement UserService in src/services/user_service.py`
- ❌ WRONG: `- [ ] Create User model` (missing ID and Story label)
- ❌ WRONG: `T001 [US1] Create model` (missing checkbox)
- ❌ WRONG: `- [ ] [US1] Create User model` (missing Task ID)
- ❌ WRONG: `- [ ] T001 [US1] Create model` (missing file path)

### Task Organization

1. **From User Stories (spec.md)** - PRIMARY ORGANIZATION:
   - Each user story (P1, P2, P3...) gets its own phase
   - Map all related components to their story:
     - Models needed for that story
     - Services needed for that story
     - Interfaces/UI needed for that story
     - If tests requested: Tests specific to that story
   - Mark story dependencies (most stories should be independent)

2. **From Contracts**:
   - Map each interface contract → to the user story it serves
   - If tests requested: Each interface contract → contract test task [P] before implementation in that story's phase

3. **From Data Model**:
   - Map each entity to the user story(ies) that need it
   - If entity serves multiple stories: Put in earliest story or Setup phase
   - Relationships → service layer tasks in appropriate story phase

4. **From Setup/Infrastructure**:
   - Shared infrastructure → Setup phase (Phase 1)
   - Foundational/blocking tasks → Foundational phase (Phase 2)
   - Story-specific setup → within that story's phase

### Phase Structure

- **Phase 1**: Setup (project initialization). 依存関係インストール（`pnpm install` 等）と Playwright ブラウザインストール（`pnpm exec playwright install --with-deps chromium`）タスクを必ず含めること
- **Phase 2**: Foundational (blocking prerequisites - MUST complete before user stories)
- **Phase 2b**: Scaffolding (see Scaffolding is MANDATORY above)
- **Phase 3+**: User Stories in priority order (P1, P2, P3...)
  - Within each story: Red (tests + E2E) → Green (implementation) → Refactor (improve)
  - Each phase should be a complete, independently testable increment
- **Final Phase**: Polish & Cross-Cutting Concerns. 全件リグレッション確認として `pnpm typecheck` → `pnpm lint` → `pnpm test:unit --coverage`（カバレッジ 80% 未満は失敗）→ `pnpm test:integration` → `pnpm test:e2e:full` の順で実行すること。typecheck・lint を先に通すことでテスト失敗の原因切り分けを容易にする。Red/Green/Refactor ではストーリー単位のテストのみ実行し、Final Phase で初めて全件テストを実行してリグレッションを検出する。サンプルテスト（`pnpm test:*:samples`）は実行しない