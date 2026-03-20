---
description: Execute the implementation planning workflow using the plan template
  to generate design artifacts.
handoffs:
- label: Create Tasks
  agent: speckit.tasks
  prompt: Break the plan into tasks
  send: true
- label: Create Checklist
  agent: speckit.checklist
  prompt: Create a checklist for the following domain...
---


<!-- Source: ec-site-arch -->
**IMPORTANT: Do not output internal thinking, analysis, or reasoning process. Output only actionable content: actions being performed, results, and status updates.**

## User Input

```text
$ARGUMENTS
```

You **MUST** consider the user input before proceeding (if not empty).

**Output Language Rule**: 出力はすべて日本語。テンプレート見出しも翻訳する。
例: "## Technical Context" → "## 技術コンテキスト"

## Pre-Execution Checks

**Check for extension hooks (before planning)**:
- Check if `.specify/extensions.yml` exists in the project root.
- If it exists, read it and look for entries under the `hooks.before_plan` key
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

1. **Setup**: Run `.specify/scripts/powershell/setup-plan.ps1 -Json` from repo root and parse JSON for FEATURE_SPEC, IMPL_PLAN, SPECS_DIR, BRANCH. For single quotes in args like "I'm Groot", use escape syntax: e.g 'I'\''m Groot' (or double-quote if possible: "I'm Groot").

2. **Load context**: Read FEATURE_SPEC and `.specify/memory/constitution.md`. Load IMPL_PLAN template (already copied). `.specify/architecture.md` が存在する場合は必ず Read すること。

3. **Execute plan workflow**: Follow the structure in IMPL_PLAN template to:
   - Fill Technical Context (mark unknowns as "NEEDS CLARIFICATION")
   - Fill Constitution Check section from constitution
   - Evaluate gates (ERROR if violations unjustified)
   - Phase 0: Generate research.md (resolve all NEEDS CLARIFICATION)
   - Phase 1: Generate data-model.md, contracts/, quickstart.md
   - Phase 1: Update agent context by running the agent script
   - Reconciliation: Validate plan.md against research.md decisions
   - Re-evaluate Constitution Check post-design

4. **Stop and report**: Command ends after Phase 2 planning. Report branch, IMPL_PLAN path, and generated artifacts.

5. **Check for extension hooks**: After reporting, check if `.specify/extensions.yml` exists in the project root.
   - If it exists, read it and look for entries under the `hooks.after_plan` key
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

## Phases

### Read 制限ルール

1. **サンプルコード Read 禁止**: `src/samples/` 配下のファイルを Read しないこと。サンプルの構成は architecture.md の Samples セクションから把握する
2. **テストファイル Read 禁止**: `tests/` 配下のファイルを Read しないこと。テストパターンの把握は implement フェーズの責務
3. **ソース Read の条件付き許可**: architecture.md で判断できないフィールドレベルの詳細（スキーマ定義、バリデーションルール、ビジネスロジック条件）を確認する必要がある場合のみ、対象ファイルの Read を許可する。対象: `src/contracts/`、`src/domains/*/api/`、`src/samples/` の該当ファイル

### Phase 0: Outline & Research

**Prerequisites:** Step 2 で Read した architecture.md の全セクション（Barrel Exports, Test IDs, Hooks, Seed Data, Pages, Domain UI Mapping, Custom Events, Auth Matrix, Domains, Contracts, Foundation, Samples）から既存プロジェクト構造を把握済みであること。

1. **Extract unknowns**: NEEDS CLARIFICATION → research task, dependencies → best practices, integrations → patterns.
2. **Barrel Exports 照合**: UI 要件を含む機能の場合、Read 済み architecture.md の Barrel Exports テーブル Description 列と spec の UI 要件を照合し、以下のテーブルを research.md に出力する。UI 要件を含まない機能の場合はスキップ。

   | UI 要件 | 該当コンポーネント | Description 一致箇所 |
   |---------|-------------------|---------------------|
   | （spec の UI 要件） | （該当コンポーネント名 or 「該当なし」） | （Description 列の引用 or 「—」） |

   該当コンポーネントがあれば使用必須。独自実装は「該当なし」の場合のみ許可。
3. **Research agents**: For each unknown/tech choice, dispatch research tasks.
4. **Consolidate** in `research.md`: Decision, Rationale, Alternatives considered. UI 要件の Decision はステップ 2 の照合テーブルの結果から導出すること。照合テーブルが空の状態で UI 関連の Decision を記述してはならない。
5. **「実装不要」検証**: 「既存で対応済み」Decision は該当コードを Read し AC 充足を確認。確認不可ならタスクとして残す

**Output**: research.md with all NEEDS CLARIFICATION resolved

### Phase 1: Design & Contracts

**Prerequisites:** `research.md` complete

1. **Extract entities from feature spec** → `data-model.md`:
   - Entity name, fields, relationships
   - Validation rules from requirements
   - State transitions if applicable

2. **Generate API contracts** from functional requirements:
   - architecture.md の Domains・API Routes・Contracts セクションを参照して既存エンドポイントとメソッドを把握する
   - Map each user action to an existing endpoint. New endpoints are added only when no existing route covers the action
   - Output OpenAPI/GraphQL schema to `/contracts/`

3. **Agent context update**:
   - Run `.specify/scripts/powershell/update-agent-context.ps1 -AgentType claude`
   - These scripts detect which AI agent is in use
   - Update the appropriate agent-specific context file
   - Add only new technology from current plan
   - Preserve manual additions between markers

**Output**: data-model.md, /contracts/*, quickstart.md, agent-specific file

### Reconciliation: plan.md と research.md の整合性チェック

**Prerequisites:** Phase 1 完了後、Constitution 再チェック前に必ず実行

research.md の全 Decision を plan.md のプロジェクト構造と照合する。各 Decision が反映されているか、却下案が残っていないか、追加決定が含まれているかを確認し、矛盾があれば plan.md を更新する（構造は「実装完了後の目標状態」を記述）。

**Output**: plan.md（整合性確認済み）

## Key rules

- Use absolute paths
- ERROR on gate failures or unresolved clarifications