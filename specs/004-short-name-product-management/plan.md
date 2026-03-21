# 実装計画: 商品管理機能

**ブランチ**: `004-short-name-product-management` | **日付**: 2026-03-21 | **仕様**: [spec.md](./spec.md)
**入力**: `/specs/004-short-name-product-management/spec.md` の機能仕様

## サマリー

管理者向け商品 CRUD・ステータス管理機能を、独立した product ドメインとして新規実装する。CQRS の考え方を適用し、既存 catalog ドメインのリポジトリを読み取り専用にリファクタリングする。catalog（購入者向け閲覧）と product（管理者向け管理）を完全に分離し、同一のインメモリストアを共有する。

## 技術コンテキスト

**言語/バージョン**: TypeScript 5 (strict mode)
**主要依存関係**: Next.js 14 (App Router), React 18, Zod, Tailwind CSS 3
**ストレージ**: インメモリ（`createStore` による globalThis 保持、HMR 対応）
**テスト**: Vitest 1.6（単体・統合）、Playwright 1.45（E2E）
**対象プラットフォーム**: Web ブラウザ
**プロジェクト種別**: Web アプリケーション（Next.js App Router）
**パフォーマンス目標**: 商品一覧 20 件を 1 秒以内に表示（SC-003）
**制約**: CQRS 分離（catalog=読み取り専用、product=書き込み + 管理者向け読み取り）
**スケール/スコープ**: 管理者向け 3 画面（一覧・登録・編集）、4 ユーザーストーリー

## 憲章チェック

*ゲート: Phase 0 リサーチ前に通過必須。Phase 1 設計後に再チェック。*

| 原則                          | 状態 | 根拠                                                                                                   |
|-------------------------------|------|--------------------------------------------------------------------------------------------------------|
| I. 共有基盤の利用             | ✅    | barrel コンポーネント（Button, Select, Pagination, ConfirmDialog 等）を使用。createRouteHandler で API Route 生成。foundation の auth/validation/errors を使用 |
| II. ドメイン分離              | ✅    | product ドメインを `src/domains/product/` に独立実装。catalog ドメインとの結合なし。契約は `src/contracts/` で共有 |
| III. TDD 必須（非交渉）       | ✅    | Red-Green-Refactor サイクルを全ストーリーで厳守                                                        |
| IV. 実装ガードレール（非交渉）| ✅    | 保護対象を改変しない。`src/contracts/`, `src/domains/`, `src/infrastructure/`, `src/app/` のみ変更     |

**違反なし。Complexity Tracking 不要。**

## プロジェクト構造

### ドキュメント（本機能）

```text
specs/004-short-name-product-management/
├── plan.md              # 本ファイル
├── research.md          # Phase 0 出力
├── data-model.md        # Phase 1 出力
├── quickstart.md        # Phase 1 出力
├── contracts/           # Phase 1 出力
│   └── api-contracts.md
└── tasks.md             # Phase 2 出力（/speckit.tasks で生成）
```

### ソースコード（実装完了後の目標状態）

```text
src/
├── contracts/
│   ├── catalog.ts                          # [変更] ProductRepository → ProductReadRepository（読み取り専用）、Create/Update/Delete スキーマを削除
│   └── product.ts                          # [新規] 管理者向け商品管理の入出力スキーマ + ProductWriteRepository インターフェース
├── infrastructure/
│   └── repositories/
│       └── product.ts                      # [変更] productReadRepository + productWriteRepository を個別エクスポート
├── domains/
│   ├── catalog/
│   │   ├── api/
│   │   │   └── index.ts                    # [変更] createProduct/updateProduct/deleteProduct スタブを削除。getProducts/getProductById のみ維持
│   │   └── ui/
│   │       └── index.tsx                   # [変更なし] 購入者向け ProductList/ProductDetail を維持
│   └── product/
│       ├── api/
│       │   └── index.ts                    # [新規] listProducts, getProduct, createProduct, updateProduct, deleteProduct ユースケース
│       └── ui/
│           └── index.tsx                   # [新規] AdminProductList（テーブル一覧 + ステータスドロップダウン + 削除）, AdminProductForm（登録・編集フォーム）
├── app/
│   ├── api/
│   │   ├── catalog/
│   │   │   └── products/
│   │   │       ├── route.ts                # [変更] POST ハンドラを削除。GET のみ維持
│   │   │       └── [id]/
│   │   │           └── route.ts            # [変更] PUT/DELETE ハンドラを削除。GET のみ維持
│   │   └── admin/
│   │       └── products/
│   │           ├── route.ts                # [新規] GET（一覧）+ POST（登録）
│   │           └── [id]/
│   │               └── route.ts            # [新規] GET（詳細）+ PUT（更新）+ DELETE（削除）
│   └── admin/
│       ├── nav.ts                          # [変更] 商品管理エントリを追加
│       └── products/
│           ├── page.tsx                    # [変更] スタブ → useFetch + DataView + AdminProductList
│           ├── new/
│           │   └── page.tsx                # [変更] スタブ → useFormSubmit + AdminProductForm（登録モード）
│           └── [id]/
│               └── edit/
│                   └── page.tsx            # [変更] スタブ → useFetch + useFormSubmit + AdminProductForm（編集モード）

tests/
├── unit/
│   └── domains/
│       └── product/
│           ├── us1/                        # [新規] 商品一覧・ステータス変更のユースケース + UI 単体テスト
│           ├── us2/                        # [新規] 商品登録のユースケース + UI 単体テスト
│           ├── us3/                        # [新規] 商品編集のユースケース + UI 単体テスト
│           └── us4/                        # [新規] 商品削除のユースケース + UI 単体テスト
├── integration/
│   └── domains/
│       └── product/
│           ├── us1/                        # [新規] 一覧・ステータス変更の契約検証
│           ├── us2/                        # [新規] 登録の契約検証
│           ├── us3/                        # [新規] 編集の契約検証
│           └── us4/                        # [新規] 削除の契約検証
└── e2e/
    ├── product-us1.spec.ts                 # [新規] 一覧・ステータス変更 E2E
    ├── product-us2.spec.ts                 # [新規] 登録 E2E
    ├── product-us3.spec.ts                 # [新規] 編集 E2E
    └── product-us4.spec.ts                 # [新規] 削除 E2E
```

**構造決定**: 既存の Next.js App Router プロジェクト構造に従い、product ドメインを `src/domains/product/` に新規作成。CQRS 分離により catalog ドメインの書き込みスタブを削除し、管理者向け API Route を `/api/admin/products/` に新設する。
