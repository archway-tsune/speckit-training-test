# ec-site-arch Preset

EC サイトアーキテクチャ向け speckit カスタマイズ Preset。

## 概要

このプリセットは speckit のコマンドとテンプレートに以下のカスタマイズを適用する:

- **TDD 必須ワークフロー**: Red → Green → Refactor の各フェーズに完了ゲートを設定
- **アーキテクチャ保護**: Foundation / Templates / Samples / Components レイヤーの凍結
- **スコープ外実装禁止**: `contracts/` に定義のない実装を禁止
- **ドメイン UI 制約**: `window.confirm/alert/prompt` 禁止、`useRouter`/`next/link` 禁止
- **テスト品質ルール**: `pnpm red:lint` / `pnpm green:lint` による機械的検証（P1-P7, R1-R2, E1-E4）
- **Phase 2b スキャフォールディング**: `pnpm scaffold:lint` による検証付きスタブ一括生成
- **日本語出力**: 全コマンドの出力を日本語に統一
- **Constitution 技術スタック**: ビルド/テストコマンド決定に使用される技術スタックセクション

## Preset の内容

### コマンド（5 ファイル）

| コマンド | カスタマイズ内容 |
|---------|---------------|
| `speckit.implement` | TDD フェーズ・ゲート原則・アーキテクチャ保護・テスト品質ルール・診断原則・E2E 実行手順 |
| `speckit.plan` | Read 制限ルール・Barrel Exports 照合・Reconciliation フェーズ・日本語出力 |
| `speckit.tasks` | TDD 必須・完了ゲート・Phase 2b スキャフォールディング・AC カバレッジ・日本語出力 |
| `speckit.specify` | 日本語出力・品質検証 |
| `speckit.constitution` | 技術スタック必須セクション・日本語出力 |

### テンプレート（3 ファイル）

| テンプレート | カスタマイズ内容 |
|------------|---------------|
| `tasks-template.md` | TDD フェーズ構造・完了ゲート・Phase 2b スキャフォールディング・AC カバレッジルール・Then 節分解・帰結カバレッジ照合 |
| `plan-template.md` | TARGET state 注記・Project Type 具体例 |
| `constitution-template.md` | Technology Stack セクション |

## 運用フロー

### 展開先プロジェクトでの初期セットアップ

```bash
# 1. speckit を初期化（デフォルトのコマンド・テンプレート・スクリプトを生成）
specify init

# 2. リリース ZIP を展開（presets/ec-site-arch/ がプロジェクトルートに配置される）
# （ZIP を展開すると presets/ec-site-arch/ と .specify/architecture.md が配置される）

# 3. Preset を適用（カスタムコマンド・テンプレートが登録される）
specify preset add --dev ./presets/ec-site-arch

# 4. 憲章を作成
# /speckit.constitution を実行
```

### speckit アップデート時の復元

```bash
# 1. speckit を再初期化（デフォルトに戻る）
specify init

# 2. Preset を再適用（パッチ適用不要）
specify preset add --dev ./presets/ec-site-arch
```

## テンプレート解決スタック

Preset のテンプレートは以下の優先順位で解決される:

1. `.specify/templates/overrides/` — プロジェクト固有のオーバーライド（最優先）
2. `.specify/presets/<id>/templates/` — **Preset テンプレート（本プリセット）**
3. `.specify/extensions/<id>/templates/` — Extension テンプレート
4. `.specify/templates/` — speckit コアテンプレート（フォールバック）

Preset に含まれないテンプレート（`spec-template.md`, `checklist-template.md`, `agent-file-template.md`）は自動的にコアにフォールバックする。

## 主要カスタマイズの詳細

### TDD 必須ワークフロー

各ユーザーストーリーは Red → Green → Refactor の順で実装する。各フェーズに完了ゲートがあり、ゲート条件を満たさないと次フェーズに進めない。

- **Phase 2b ゲート**: `pnpm scaffold:lint` exit 0
- **Red ゲート**: `pnpm red:lint <テストパス>` exit 0
- **Green ゲート**: `pnpm green:lint <ソース・テストパス>` exit 0

**Red フェーズ必須手順**:

1. **Then 節分解（テスト作成前）**: 対象 US の全 AC の Then 節を分解し帰結テーブル（AC番号・Then節・帰結・アサーション対象の4列）を出力。テーブル出力なしにテストコード作成禁止。アサーション対象は**ユーザーが観測可能な状態変化**で記述すること（内部メカニズムは不可）
2. テストコード作成（Unit / Integration / E2E）
3. **帰結カバレッジ照合（テスト実行前）**: Then 節分解テーブルの各帰結に対応する `expect()` アサーションがテストコードに存在するか照合。未カバーの帰結があればテスト追記してから実行
4. テスト実行（FAIL 確認）

### テスト品質ルール

`pnpm red:lint` で機械的に検証される禁止パターン:

- **P1-P7（全テスト共通）**: `toThrow(NotImplementedError)`, 引数なし `toThrow()`, `it.todo/skip`, 条件付きアサーション等
- **R1-R2（単体・統合）**: `beforeEach` 必須、`@/contracts/` import 必須
- **E1-E4（E2E）**: `waitForLoadState('networkidle')` 必須、`waitForTimeout()` 禁止、timeout 明示必須

### アーキテクチャ保護

以下のディレクトリは変更禁止（import のみ許可）:

- `src/samples/`, `src/foundation/`, `src/templates/`, `src/components/`, `tests/unit/templates/`
- `src/app/(buyer)/layout.tsx`（構造変更禁止、ナビリンクは `nav.ts` で管理）
