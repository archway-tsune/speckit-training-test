<!--
Sync Impact Report
- Version change: 0.0.0 → 1.0.0 (initial ratification)
- Added principles:
  - I. 共有基盤の利用
  - II. ドメイン分離
  - III. TDD必須（非交渉）
  - IV. 実装ガードレール（非交渉）
- Added sections:
  - 技術スタック
  - 認証・認可
  - 品質基準
  - 命名規約
  - テスト配置規約
  - 開発コマンド
  - 開発ワークフロー
  - 統制
- Removed sections: none
- Templates requiring updates:
  - .specify/templates/plan-template.md ✅ 整合性確認済（Constitution Checkセクション汎用）
  - .specify/templates/spec-template.md ✅ 整合性確認済（Given-When-Then形式一致）
  - .specify/templates/tasks-template.md ✅ 整合性確認済（TDDフェーズ構造一致）
- Follow-up TODOs: none
-->
# トレーニングECサイト憲章

## 核心原則

### I. 共有基盤の利用

UIは `src/components/`、APIは `src/templates/api/`、共通処理は `src/foundation/` を使用しなければならない（MUST）。これらの共有基盤に対する独自実装は禁止する。

- 共有UIコンポーネント（レイアウト、フォーム、フィードバック、ナビゲーション等）は `src/components/` からインポートする
- APIルートハンドラーは `src/templates/api/` の `createRouteHandler()` 等を使用する
- 認証・エラーハンドリング・ログ・バリデーション等の共通処理は `src/foundation/` を使用する
- 共有基盤に存在する機能を独自に再実装してはならない

### II. ドメイン分離

各ドメインは `src/domains/[domain]/` に独立して実装しなければならない（MUST）。ドメイン間の依存はAPI経由のみとする。

- 対象ドメイン: Catalog, Cart, Orders, Products
- 各ドメインは `api/`（サーバーサイドロジック）と `ui/`（UIコンポーネント）を持つ
- ドメイン間で直接インポートしてはならない。連携が必要な場合はAPI経由とする
- `src/contracts/` で共有インターフェース（DTO・リポジトリ契約）を定義する

### III. TDD必須（非交渉）

テスト駆動開発はすべての実装において必須であり、例外は認めない。Red-Green-Refactorサイクルを厳守する。

- **Red**: 4種テスト（単体・UI単体・統合・E2E）を作成し、シェルで実行して失敗を確認する。仕様ベース（Given-When-Then）で記述し、失敗理由は未実装（NotImplementedError）のみを許可する
- **Green**: テストコードの変更は禁止する。実装コードのみで全テストを成功させる
- **Refactor**: 当該ストーリーで変更したコードのみリファクタリングする。全テストをシェルで実行して成功を確認する

### IV. 実装ガードレール（非交渉）

保護対象への改変は禁止する。段階的実装とテスト完全通過を厳守する。

- **保護対象（改変禁止）**: `src/foundation/`, `src/templates/`, `src/components/`, `src/samples/`, `src/app/(samples)/`, プロジェクトルート設定ファイル（`tsconfig.json`, `next.config.*` 等）
- **変更許可**: `src/contracts/`, `src/infrastructure/`, `src/domains/`, `src/app/`（samples除く）, `tests/`
- テスト失敗が残る状態で次ストーリーに進んではならない
- スタブ置換（NotImplementedError → 本番実装）で段階的に実装する
- `spec.md` を唯一の情報源とし、要件のスキップは禁止する

## 技術スタック

- **フレームワーク**: Next.js 14 (App Router) + React 18
- **言語**: TypeScript 5 (strict mode)
- **スタイリング**: Tailwind CSS 3
- **バリデーション**: Zod
- **単体・統合テスト**: Vitest
- **E2Eテスト**: Playwright
- **パッケージマネージャ**: pnpm（npm・yarn の使用は禁止）

## 認証・認可

- **ロール**: buyer（購入者）, admin（管理者）
- **認証方式**: セッション方式（Cookie-based）
- **CSRF対策**: 必須
- **RBAC二重防御**: 画面遷移レベル（ミドルウェア）+ 業務実行レベル（APIハンドラー）の両方で認可チェックを行う

## 品質基準

- TypeScript strict モード + ESLint エラー0件を維持しなければならない（MUST）
- テストカバレッジ80%以上を達成しなければならない（MUST）
- E2Eテストは主要導線をカバーし、実行証跡の提示義務がある
- パフォーマンス: 一覧ページ初回ロード3秒以内

## 命名規約

| 対象 | 規約 | 例 |
|------|------|----|
| ファイル名 | kebab-case | `product-card.tsx` |
| コンポーネント / 型 | PascalCase | `ProductCard`, `GetProductsOutput` |
| 関数 | camelCase | `getProducts`, `formatPrice` |
| 定数 | UPPER_SNAKE_CASE | `DEFAULT_PAGE_SIZE` |

## テスト配置規約

- **本番テスト**: `tests/{unit,integration}/domains/[domain]/`, `tests/e2e/`
- **サンプルテスト**: `src/samples/tests/`（本番テストをサンプルディレクトリに追加してはならない）

## 開発コマンド

| コマンド | 用途 |
|---------|------|
| `pnpm dev` | 開発サーバー起動 |
| `pnpm build` | プロダクションビルド |
| `pnpm typecheck` | TypeScript型チェック |
| `pnpm lint` | ESLintチェック |
| `pnpm test:unit` | 単体テスト実行 |
| `pnpm test:integration` | 統合テスト実行 |
| `pnpm test:e2e` | E2Eテスト実行 |

## 開発ワークフロー

ユーザーストーリー単位でフェーズ分割し、独立した実装・テストを行う。

1. `src/contracts/` で共有インターフェースを定義する
2. `src/samples/` の参照実装を参考にする
3. `src/domains/[domain]/` のスタブを本番実装に置換する
4. `src/infrastructure/` でリポジトリ等のインフラ層を実装する
5. 実装完了後に `nav.ts` へのエントリ追加で段階的に機能を公開する

## 統制

- 本憲章は他のすべての慣行に優先する
- 本憲章の修正にはドキュメント化・承認・移行計画が必要である
- すべての実装は本憲章の原則に準拠しなければならない（MUST）
- 複雑性の追加は正当化が必要であり、最小限に留めなければならない

**バージョン**: 1.0.0 | **批准日**: 2026-03-21 | **最終改定日**: 2026-03-21
