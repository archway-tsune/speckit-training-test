# Implementation Plan: カート管理

**Branch**: `002-cart-management` | **Date**: 2026-03-21 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-cart-management/spec.md`

## サマリー

購入者がカートに商品を追加し、内容確認・数量変更・削除を行える機能を実装する。既存のカート契約（`src/contracts/cart.ts`）・API Route・インフラ層（インメモリリポジトリ）のスキャフォールドに対して、消費税計算（10%、端数切り捨て）・在庫チェック・数量範囲制限（1〜99）を追加し、ドメイン層（ユースケース + CartView UI）を本実装する。

## 技術コンテキスト

**Language/Version**: TypeScript 5 (strict mode)
**Primary Dependencies**: Next.js 14 (App Router), React 18, Zod, Tailwind CSS 3
**Storage**: インメモリ（`createStore` による globalThis 保持、HMR 対応済み）
**Testing**: Vitest (単体・統合), Playwright (E2E)
**Target Platform**: Web (ブラウザ)
**Project Type**: Web application (Next.js App Router)
**Performance Goals**: 数量変更後の合計更新 1秒以内 (SC-002)
**Constraints**: buyer ロール認証必須、消費税10%固定（端数切り捨て）
**Scale/Scope**: カート1ユーザー1つ、アイテム数量1〜99

## 憲章チェック

*GATE: Phase 0 リサーチ前に合格必須。Phase 1 設計後に再チェック。*

| 原則 | 判定 | 根拠 |
|------|------|------|
| I. 共有基盤の利用 | ✅ PASS | 全 UI コンポーネント（Button, ConfirmDialog, QuantitySelector, useToast, DataView 等）を `@/components` から使用。API Route は既存ハンドラパターンを踏襲。独自実装なし |
| II. ドメイン分離 | ✅ PASS | Cart ドメインは `src/domains/cart/` に独立。Product 情報は ProductFetcher インターフェース経由で取得し、Catalog ドメインへの直接依存なし |
| III. TDD 必須 | ✅ PASS | US1〜US4 各ストーリーで Red-Green-Refactor サイクルを実施。単体・統合・E2E の全テストレベルをカバー |
| IV. 実装ガードレール | ✅ PASS | 変更対象は `src/contracts/`, `src/domains/cart/`, `src/infrastructure/repositories/cart.ts`, `src/app/(buyer)/`（samples 除く）, `tests/` のみ。保護対象への変更なし |

## プロジェクト構造

### ドキュメント（本フィーチャー）

```text
specs/002-cart-management/
├── plan.md              # 本ファイル
├── research.md          # Phase 0 リサーチ結果
├── data-model.md        # Phase 1 データモデル
├── quickstart.md        # Phase 1 統合シナリオ
├── contracts/           # Phase 1 契約変更仕様
│   └── cart-changes.md  # cart.ts への変更差分
├── checklists/
│   └── requirements.md  # 仕様品質チェックリスト
└── tasks.md             # Phase 2 タスク（/speckit.tasks で生成）
```

### ソースコード（実装完了後の目標状態）

```text
src/
├── contracts/
│   └── cart.ts                    # CartItemSchema に stock 追加、CartSchema に tax・total 追加、UpdateCartItemInputSchema に max(99) 追加、ProductFetcher に stock 追加
├── domains/
│   └── cart/
│       ├── api/
│       │   └── index.ts           # getCart・addToCart・updateCartItem・removeFromCart の本実装（在庫チェック・税計算含む）
│       └── ui/
│           └── index.tsx          # CartView 本実装（商品一覧・合計表示・数量変更・削除確認ダイアログ・空状態）
├── infrastructure/
│   └── repositories/
│       ├── cart.ts                # calculateCart に tax・total 計算追加、productFetcher に stock 追加
│       └── product.ts            # 変更なし（参照のみ）
├── app/
│   ├── (buyer)/
│   │   ├── cart/
│   │   │   └── page.tsx           # useFetch + DataView + コールバック注入パターンで CartView をレンダリング
│   │   ├── catalog/
│   │   │   └── [id]/
│   │   │       └── page.tsx       # handleAddToCart にトースト通知・emitCartUpdated・エラーハンドリング追加
│   │   └── nav.ts                 # { href: '/cart', label: 'カート' } エントリ追加
│   └── api/
│       └── cart/                  # 変更なし（API Route は既にスキャフォールド済み）
│           ├── route.ts
│           └── items/
│               ├── route.ts
│               └── [productId]/
│                   └── route.ts

tests/
├── unit/
│   └── domains/
│       └── cart/
│           ├── us1/               # カート追加のユースケース単体テスト・UI 単体テスト
│           ├── us2/               # カート表示のユースケース単体テスト・UI 単体テスト
│           ├── us3/               # 数量変更のユースケース単体テスト・UI 単体テスト
│           └── us4/               # 商品削除のユースケース単体テスト・UI 単体テスト
├── integration/
│   └── domains/
│       └── cart/
│           ├── us1/               # カート追加の API 統合テスト（スキーマ検証）
│           ├── us2/               # カート表示の API 統合テスト
│           ├── us3/               # 数量変更の API 統合テスト
│           └── us4/               # 商品削除の API 統合テスト
└── e2e/
    ├── cart-us1.spec.ts           # カート追加 E2E テスト
    ├── cart-us2.spec.ts           # カート表示 E2E テスト
    ├── cart-us3.spec.ts           # 数量変更 E2E テスト
    └── cart-us4.spec.ts           # 商品削除 E2E テスト
```

**構造決定**: 既存プロジェクト構造（Next.js App Router）を踏襲。新規ディレクトリ作成は `tests/` 配下のテストディレクトリのみ。ソースコードは既存スキャフォールドの本実装化が中心。
