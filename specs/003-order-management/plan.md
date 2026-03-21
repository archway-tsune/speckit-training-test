# 実装計画: 注文機能

**ブランチ**: `003-order-management` | **日付**: 2026-03-21 | **仕様**: [spec.md](./spec.md)

## 概要

購入者がカート内商品からチェックアウト・注文確定を行い、注文履歴・詳細を閲覧できる機能。管理者は全注文の閲覧とステータス更新（ステートマシンパターン）が可能。消費税（10%、端数切り捨て）の自動計算と、注文確定後のカート自動クリアを含む。

## 技術コンテキスト

**言語/バージョン**: TypeScript 5 (strict mode) + Next.js 14 (App Router)
**主要依存**: React 18, Zod, Tailwind CSS 3
**ストレージ**: インメモリ（createStore による globalThis 保持、HMR 対応済み）
**テスト**: Vitest (単体・統合), Playwright (E2E)
**ターゲット**: Web アプリケーション
**プロジェクト種別**: Web アプリケーション（Next.js App Router）
**パフォーマンス目標**: 一覧ページ初回ロード3秒以内
**制約**: 決済処理・配送先住所は本スコープ外
**スケール**: 購入者（buyer）+ 管理者（admin）の2ロール

## 憲章チェック

### I. 共有基盤の利用 — PASS

- UI: `@/components` バレルからインポート（StatusBadge, Pagination, formatPrice, DataView, Button, Select, ConfirmDialog, BackButton, AlertBanner, BuyerLayout, AdminLayout 等）
- API: `createRouteHandler` で API Route 生成（手書き try-catch の既存ルートを移行）
- 認証: `@/foundation/auth` の authorize, requireSession 等を使用
- バリデーション: `@/foundation/validation` の validate を使用

### II. ドメイン分離 — PASS

- `src/domains/orders/api/` — ユースケース（getOrders, getOrderById, createOrder, updateOrderStatus）
- `src/domains/orders/ui/` — 購入者向け UI（OrderList, OrderDetail）
- `src/contracts/orders.ts` — 共有インターフェース（変更あり: subtotal/tax/total 追加）
- カートとの連携は CartFetcher インターフェース経由（API 経由の原則に準拠）

### III. TDD 必須 — PASS

- US1〜US4 の各ストーリーで Red-Green-Refactor サイクルを実施
- 単体テスト: ユースケース + UI コンポーネント
- 統合テスト: スキーマ検証
- E2E テスト: 画面遷移フロー

### IV. 実装ガードレール — PASS

- 保護対象（`src/foundation/`, `src/templates/`, `src/components/`, `src/samples/`）は変更しない
- `src/contracts/orders.ts` の変更は許可範囲（OrderSchema の金額フィールド更新）
- `src/infrastructure/repositories/order.ts` の変更は許可範囲

## プロジェクト構造

### ドキュメント（本機能）

```text
specs/003-order-management/
├── plan.md              # 本ファイル
├── spec.md              # 機能仕様書
├── research.md          # リサーチ結果
├── data-model.md        # データモデル
├── quickstart.md        # テストシナリオ
├── contracts/           # API 契約
│   └── orders-api.md
├── checklists/          # 品質チェックリスト
│   └── requirements.md
└── tasks.md             # タスク一覧（/speckit.tasks で生成）
```

### ソースコード（実装完了後の目標状態）

```text
src/
├── contracts/
│   └── orders.ts                          # OrderSchema 更新（subtotal/tax/total）
├── domains/
│   └── orders/
│       ├── api/
│       │   └── index.ts                   # ユースケース実装（ステートマシン含む）
│       └── ui/
│           └── index.tsx                  # OrderList, OrderDetail コンポーネント
├── infrastructure/
│   └── repositories/
│       └── order.ts                       # リポジトリ更新（subtotal/tax/total 対応）
├── app/
│   ├── (buyer)/
│   │   ├── nav.ts                         # 注文履歴リンク追加
│   │   ├── checkout/
│   │   │   ├── page.tsx                   # チェックアウト画面
│   │   │   └── complete/
│   │   │       └── page.tsx               # 注文完了画面（新規）
│   │   └── orders/
│   │       ├── page.tsx                   # 注文一覧（useFetch + DataView + OrderList）
│   │       └── [id]/
│   │           └── page.tsx               # 注文詳細（useFetch + DataView + OrderDetail）
│   ├── admin/
│   │   ├── nav.ts                         # 注文管理リンク追加
│   │   └── orders/
│   │       ├── page.tsx                   # 管理者注文一覧（useFetch + DataView + Select フィルタ）
│   │       └── [id]/
│   │           └── page.tsx               # 管理者注文詳細 + ステータス更新
│   └── api/
│       └── orders/
│           ├── route.ts                   # createRouteHandler 移行
│           └── [id]/
│               └── route.ts               # createRouteHandler 移行

tests/
├── unit/
│   └── domains/
│       └── orders/
│           ├── us1/                       # チェックアウト・注文確定
│           │   ├── usecase.test.ts
│           │   └── ui.test.tsx
│           ├── us2/                       # 注文履歴・詳細
│           │   ├── usecase.test.ts
│           │   └── ui.test.tsx
│           ├── us3/                       # 管理者注文管理
│           │   └── usecase.test.ts
│           └── us4/                       # アクセス制御
│               └── usecase.test.ts
├── integration/
│   └── domains/
│       └── orders/
│           ├── us1/
│           │   └── api.test.ts
│           ├── us2/
│           │   └── api.test.ts
│           ├── us3/
│           │   └── api.test.ts
│           └── us4/
│               └── api.test.ts
└── e2e/
    ├── orders-us1.spec.ts
    ├── orders-us2.spec.ts
    ├── orders-us3.spec.ts
    └── orders-us4.spec.ts
```

**構造決定**: 既存の Next.js App Router 構成に従い、`src/domains/orders/` にドメインロジック、`src/app/` にページ、`tests/` にテストを配置する。管理者向け UI は page.tsx 内でインライン実装（ドメイン UI Mapping に管理者コンポーネント定義がないため）。注文完了ページ `checkout/complete/page.tsx` を新規追加。

## 複雑性トラッキング

> 憲章チェックに違反がないため、記載なし。
