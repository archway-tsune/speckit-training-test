import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { findDomainStubs, validateBarrelComment } from '../../../../scripts/scaffold-lint-rules';

describe('UI スタブのバレルコメント検証', () => {
  const tmpDir = join(process.cwd(), 'tmp-test-domains');

  beforeEach(() => {
    // テスト用ドメインディレクトリを作成
    mkdirSync(join(tmpDir, 'catalog', 'api'), { recursive: true });
    mkdirSync(join(tmpDir, 'catalog', 'ui'), { recursive: true });
    writeFileSync(
      join(tmpDir, 'catalog', 'api', 'index.ts'),
      '// @see barrel: Layout (@/components)\nexport function getProducts() { throw new Error(); }',
    );
    writeFileSync(
      join(tmpDir, 'catalog', 'ui', 'ProductList.tsx'),
      'export function ProductList() { throw new Error(); }',
    );
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it('findDomainStubs が UI ファイルを返す (AC-1-1, FR-001)', () => {
    const stubs = findDomainStubs(tmpDir);
    const uiStubs = stubs.filter((s) => s.includes('/ui/'));
    expect(uiStubs.length).toBeGreaterThan(0);
  });

  it('findDomainStubs が API ファイルも引き続き返す (AC-1-3, FR-003)', () => {
    const stubs = findDomainStubs(tmpDir);
    const apiStubs = stubs.filter((s) => s.includes('/api/'));
    expect(apiStubs.length).toBeGreaterThan(0);
  });

  it('UI ディレクトリが存在しないドメインはスキップする (FR-004)', () => {
    mkdirSync(join(tmpDir, 'orders', 'api'), { recursive: true });
    writeFileSync(
      join(tmpDir, 'orders', 'api', 'index.ts'),
      '// @see barrel: Layout (@/components)\nexport function createOrder() {}',
    );
    const stubs = findDomainStubs(tmpDir);
    // orders ドメインは api のみ、UI なし → エラーなくスキップ
    const ordersUi = stubs.filter((s) => s.includes('orders/ui/'));
    expect(ordersUi).toHaveLength(0);
    // orders の api は含まれる
    const ordersApi = stubs.filter((s) => s.includes('orders/api/'));
    expect(ordersApi).toHaveLength(1);
  });

  it('index.ts はチェック対象外 (Edge Case)', () => {
    writeFileSync(
      join(tmpDir, 'catalog', 'ui', 'index.ts'),
      'export { ProductList } from "./ProductList";',
    );
    const stubs = findDomainStubs(tmpDir);
    const indexStubs = stubs.filter((s) => s.endsWith('/ui/index.ts'));
    expect(indexStubs).toHaveLength(0);
  });

  it('バレルコメントなし UI ファイルでエラーを検出する (AC-1-1)', () => {
    const content = 'export function ProductList() { throw new Error(); }';
    const errors = validateBarrelComment(content, 'src/domains/catalog/ui/ProductList.tsx');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('@see barrel:');
  });

  it('バレルコメントあり UI ファイルはエラーなし (AC-1-2)', () => {
    const content = '// @see barrel: Layout, Header (@/components)\nexport function ProductList() { throw new Error(); }';
    const errors = validateBarrelComment(content, 'src/domains/catalog/ui/ProductList.tsx');
    expect(errors).toHaveLength(0);
  });
});
