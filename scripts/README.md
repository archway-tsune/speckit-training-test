# Scripts

## Harness Engineering

LLM エージェントが同じミスを繰り返さないよう、構造的に防止するためのスクリプト群。

> "Anytime you find an agent makes a mistake, you take the time to engineer a solution
> such that the agent never makes that mistake again."
> — Mitchell Hashimoto, [My AI Adoption Journey](https://mitchellh.com/writing/my-ai-adoption-journey)

指示文書（AGENTS.md / speckit コマンド定義）で「〜するな」と書いても守られなかった失敗パターンに対し、
**ツールとして封じ込めて逸脱の余地を無くす**アプローチを採る。

### 品質ゲート Lint

**防止する失敗**: LLM が「テスト PASS = 完了」と短絡し、スタブの構造不備やテストの禁止パターン、
ドメイン実装の制約違反を見落としたまま次フェーズに進む。

**解決**: 各フェーズ境界に機械的な検証ゲートを設置し、lint PASS なしに次フェーズへの進行を禁止する。

| スクリプト | npm script | 検証内容 | ゲート |
|-----------|-----------|---------|--------|
| `scaffold-lint-rules.ts` + `scaffold-lint.mjs` | `pnpm scaffold:lint` | スタブ構造・nav.ts エントリ・API route バレルインポート | Phase 2b → Red |
| `red-lint-rules.ts` + `red-lint.mjs` | `pnpm red:lint` | テスト品質（P1-P7, R1-R2, E1-E4） | Red → Green |
| `domain-lint-rules.ts` + `domain-lint.mjs` | `pnpm domain:lint` | ドメイン実装制約（D1-D4, S1-S2） | — |
| `green-lint.mjs` | `pnpm green:lint` | `domain:lint` + `red:lint` 統合実行 | Green → Refactor |

各ツールは `*-rules.ts`（TypeScript バリデーション関数、vitest でテスト可能）と `*.mjs`（CLI エントリポイント）のペアで構成。`green-lint.mjs` は domain:lint と red:lint を子プロセスとして順次実行する統合ゲートであり、独自のバリデーション関数は持たない。

### E2E コールドスタート対策 — `global-setup.ts`

**防止する失敗**: Next.js dev モードでは最初のリクエスト時にルートのコンパイルが発生し、Red モードの `--timeout 10000`（10s）を超えてテストがタイムアウトする。

**解決**: `playwright.config.ts` の `globalSetup` でテスト実行前に主要ルートへ HTTP リクエストを送り、コンパイルを事前に完了させる。ローカル（`e2e-run.sh` 経由）と CI（`webServer` 経由）の両方で動作する。個別テストの `beforeAll` ウォームアップは不要。

### E2E 実行ラッパー — `e2e-run.sh`

**防止する失敗**:
1. LLM がサーバー起動・プロセス掃除・Playwright オプションを自己判断で組み立て、手順の抜けやプロセス残存でテストがハングする
2. LLM が出力の長さに対処するため `| tail` パイプを付け、SIGPIPE でプロセス中断・exit code 不正伝播が発生する
3. `pnpm dev`（port 3000）と E2E テスト用 dev サーバー（port 3099）が同じ `.next/` ディレクトリを共有し、再コンパイル競合で 404 が発生する

**解決**: 全手順をワンコマンドに封じ込め、LLM は `pnpm test:e2e:red <path>` を呼ぶだけ。
Playwright の詳細出力は `test-results/e2e-run.log` に保存し、ターミナルにはサマリーのみ表示する。
E2E 用サーバーは `NEXT_DIST_DIR=.next-test` でビルド出力ディレクトリを分離し、通常の dev サーバーとの競合を防止する。

| 用途 | コマンド | 内部動作 |
|------|---------|---------|
| Red E2E | `pnpm test:e2e:red <path>` | pkill → サーバー起動 → `--retries 0 --timeout 10000` → サマリー表示 |
| Green E2E | `pnpm test:e2e:green <path>` | pkill → サーバー起動 → `-x` → サマリー表示 |
| Full E2E | `pnpm test:e2e:full` | pkill → サーバー起動 → デフォルト設定 → サマリー表示 |
| Sample Red E2E | `pnpm test:e2e:sample-red <path>` | pkill → サーバー起動 → `--config playwright.samples.config.ts --retries 0 --timeout 10000` → サマリー表示 |
| Sample Green E2E | `pnpm test:e2e:sample-green <path>` | pkill → サーバー起動 → `--config playwright.samples.config.ts -x` → サマリー表示 |
| Sample Full E2E | `pnpm test:e2e:sample-full` | pkill → サーバー起動 → `--config playwright.samples.config.ts` → サマリー表示 |
| CI E2E | `pnpm test:e2e` | `playwright test`（CI は webServer 設定でサーバー起動、出力制御なし） |

**出力**: ターミナルにはサマリー（PASS/FAIL・テスト数・所要時間）のみ。詳細は `test-results/e2e-run.log` を参照。失敗時はログファイルパスがサマリーに表示される。

#### TDD フェーズ別テストコマンド一覧

| フェーズ | 単体テスト | 統合テスト | E2E テスト |
|---------|-----------|-----------|-----------|
| Red | `pnpm test:unit:only tests/unit/domains/<domain>/us<N>/` | `pnpm test:integration:only tests/integration/domains/<domain>/us<N>/` | `pnpm test:e2e:red tests/e2e/<domain>-us<N>.spec.ts` |
| Green | `pnpm test:unit:only tests/unit/domains/<domain>/us<N>/` | `pnpm test:integration:only tests/integration/domains/<domain>/us<N>/` | `pnpm test:e2e:green tests/e2e/<domain>-us<N>.spec.ts` |
| Refactor | `pnpm test:unit:only tests/unit/domains/<domain>/us<N>/` | `pnpm test:integration:only tests/integration/domains/<domain>/us<N>/` | `pnpm test:e2e:green tests/e2e/<domain>-us<N>.spec.ts` |
| Final Phase | `pnpm typecheck` → `pnpm lint` → `pnpm test:unit --coverage` | `pnpm test:integration` | `pnpm test:e2e:full` |

- Red/Green/Refactor はストーリー単位（パス指定）。Final Phase のみ全件実行
- サンプル E2E の全件実行は `pnpm test:e2e:sample-full`（`e2e-run.sh --samples` 経由）
- `pnpm test:e2e`（パス指定なし・`e2e-run.sh` 非経由）は CI 専用。ローカルでは使用しない
