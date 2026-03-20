# 実装計画: カタログ閲覧機能

**ブランチ**: `001-catalog-browse` | **日付**: 2026-03-21 | **仕様**: [spec.md](./spec.md)
**入力**: `specs/001-catalog-browse/spec.md`

## サマリー

購入者が認証なしで商品カタログを閲覧できる機能を実装する。商品一覧（カード形式、12件/ページ、ページネーション）、商品詳細（カート追加ボタン付き）、キーワード検索の3機能で構成。既存の契約・API Route・ページファイルのスタブを本番実装に置換し、共有コンポーネント（ProductCard, Pagination, SearchBar, StatusBadge, BackButton 等）を活用する。

## 技術コンテキスト

**言語/バージョン**: TypeScript 5 (strict mode)
**フレームワーク**: Next.js 14 (App Router) + React 18
**スタイリング**: Tailwind CSS 3
**バリデーション**: Zod
**ストレージ**: インメモリストア（HMR 対応 createStore）
**テスト**: Vitest（単体・統合）, Playwright（E2E）
**プロジェクトタイプ**: Web アプリケーション（単一プロジェクト）
**パフォーマンス目標**: 一覧ページ初回ロード 3 秒以内
**制約**: 認証不要でアクセス可能、カート機能のバックエンドはスコープ外
**規模**: 3 ユーザーストーリー、商品一覧 + 詳細 + 検索

## 憲章チェック

*GATE: Phase 0 リサーチ前に合格必須。Phase 1 設計後に再チェック。*

| 原則 | 状態 | 根拠 |
|------|------|------|
| I. 共有基盤の利用 | ✅ 合格 | ProductCard, Pagination, SearchBar, StatusBadge, BackButton, DataView, useFetch, Button, Empty, formatPrice をすべて `src/components/` から使用。独自実装なし |
| II. ドメイン分離 | ✅ 合格 | catalog ドメインのみ変更。カートとの連携は API 経由（POST /api/cart/items） |
| III. TDD 必須 | ✅ 合格 | 4種テスト（単体・UI単体・統合・E2E）をストーリーごとに Red→Green→Refactor で実施 |
| IV. 実装ガードレール | ✅ 合格 | 変更対象は contracts, infrastructure, domains, app（samples除く）, tests のみ。保護対象への変更なし |

## プロジェクト構造

### ドキュメント（本機能）

```text
specs/001-catalog-browse/
├── plan.md              # 本ファイル
├── research.md          # Phase 0 出力
├── data-model.md        # Phase 1 出力
├── quickstart.md        # Phase 1 出力
├── contracts/           # Phase 1 出力
│   └── catalog-api.md   # API 契約定義
└── tasks.md             # Phase 2 出力（/speckit.tasks で生成）
```

### ソースコード（実装完了後の目標状態）

```text
src/
├── contracts/
│   └── catalog.ts               # 変更: stock フィールド追加、keyword パラメータ追加、limit デフォルト 12
├── infrastructure/
│   └── repositories/
│       └── product.ts           # 変更: PRODUCTS を15件以上に拡充（Lorem Picsum画像、在庫切れ・画像なし含む）、findAll に keyword 検索対応、count に keyword 対応
├── domains/
│   └── catalog/
│       ├── api/
│       │   └── index.ts         # 変更: getProducts（keyword検索・ページネーション）, getProductById のスタブを本番実装に置換
│       └── ui/
│           └── index.tsx         # 変更: ProductList（SearchBar+ProductCard+Pagination+StatusBadge）, ProductDetail（ImagePlaceholder+BackButton+Button）のスタブを本番実装に置換
├── app/
│   ├── (buyer)/
│   │   ├── nav.ts               # 変更: buyerNavLinks に { href: '/catalog', label: '商品一覧' } 追加
│   │   ├── catalog/
│   │   │   └── page.tsx         # 既存（変更なし）: ProductList に委譲
│   │   └── catalog/[id]/
│   │       └── page.tsx         # 既存（変更なし）: ProductDetail に委譲
│   └── api/
│       └── catalog/
│           └── products/
│               ├── route.ts     # 変更: keyword クエリパラメータ対応、limit デフォルト 12
│               └── [id]/
│                   └── route.ts # 既存（変更なし）

tests/
├── unit/
│   └── domains/
│       └── catalog/
│           ├── us1/
│           │   ├── usecase.test.ts  # 新規: getProducts ユースケース単体テスト
│           │   └── ui.test.tsx      # 新規: ProductList UI 単体テスト
│           ├── us2/
│           │   ├── usecase.test.ts  # 新規: getProductById ユースケース単体テスト
│           │   └── ui.test.tsx      # 新規: ProductDetail UI 単体テスト
│           └── us3/
│               └── usecase.test.ts  # 新規: キーワード検索ユースケース単体テスト
├── integration/
│   └── domains/
│       └── catalog/
│           ├── us1/
│           │   └── api.test.ts      # 新規: 商品一覧 API 統合テスト
│           ├── us2/
│           │   └── api.test.ts      # 新規: 商品詳細 API 統合テスト
│           └── us3/
│               └── api.test.ts      # 新規: 商品検索 API 統合テスト
└── e2e/
    ├── catalog-us1.spec.ts          # 新規: 商品一覧 E2E テスト
    ├── catalog-us2.spec.ts          # 新規: 商品詳細 E2E テスト
    └── catalog-us3.spec.ts          # 新規: 商品検索 E2E テスト
```

**構造決定**: 既存の Next.js App Router + ドメイン分離構造を踏襲。page.tsx は既存（変更不要）でドメイン UI コンポーネントに委譲するパターン。変更対象は contracts → infrastructure → domains → API Route → nav.ts の順。

## 複雑性トラッキング

憲章チェックに違反なし。追加の複雑性正当化は不要。
