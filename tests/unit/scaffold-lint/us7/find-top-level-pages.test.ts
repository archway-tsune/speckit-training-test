import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { findTopLevelPages } from '../../../../scripts/scaffold-lint-rules';

describe('findTopLevelPages', () => {
  const testDir = join(process.cwd(), 'tmp-test-app-dir');

  beforeEach(() => {
    mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true });
  });

  // US3-AC1: buyer トップレベルページを検出する
  it('buyer トップレベルページを検出する', () => {
    const buyerDir = join(testDir, '(buyer)', 'cart');
    mkdirSync(buyerDir, { recursive: true });
    writeFileSync(join(buyerDir, 'page.tsx'), 'export default function Page() {}');

    const pages = findTopLevelPages(testDir);
    expect(pages).toContain('src/app/(buyer)/cart/page.tsx');
  });

  // US3-AC2: admin トップレベルページを検出する
  it('admin トップレベルページを検出する', () => {
    const adminDir = join(testDir, 'admin', 'products');
    mkdirSync(adminDir, { recursive: true });
    writeFileSync(join(adminDir, 'page.tsx'), 'export default function Page() {}');

    const pages = findTopLevelPages(testDir);
    expect(pages).toContain('src/app/admin/products/page.tsx');
  });

  // US3-AC4: サブページはスキップする
  it('サブページ（深さ2以上）はスキップする', () => {
    const subDir = join(testDir, '(buyer)', 'catalog', '[id]');
    mkdirSync(subDir, { recursive: true });
    writeFileSync(join(subDir, 'page.tsx'), 'export default function Page() {}');

    const pages = findTopLevelPages(testDir);
    expect(pages).not.toContain('src/app/(buyer)/catalog/[id]/page.tsx');
  });

  // エッジケース: samples ページはスキップする
  it('(samples) 配下のページはスキップする', () => {
    const samplesDir = join(testDir, '(samples)', 'sample', '(buyer)', 'catalog');
    mkdirSync(samplesDir, { recursive: true });
    writeFileSync(join(samplesDir, 'page.tsx'), 'export default function Page() {}');

    const pages = findTopLevelPages(testDir);
    const samplePages = pages.filter(p => p.includes('(samples)'));
    expect(samplePages).toHaveLength(0);
  });

  // 複数ページを同時に検出する
  it('buyer と admin の両方のトップレベルページを検出する', () => {
    const buyerDir = join(testDir, '(buyer)', 'cart');
    const adminDir = join(testDir, 'admin', 'orders');
    mkdirSync(buyerDir, { recursive: true });
    mkdirSync(adminDir, { recursive: true });
    writeFileSync(join(buyerDir, 'page.tsx'), 'export default function Page() {}');
    writeFileSync(join(adminDir, 'page.tsx'), 'export default function Page() {}');

    const pages = findTopLevelPages(testDir);
    expect(pages).toContain('src/app/(buyer)/cart/page.tsx');
    expect(pages).toContain('src/app/admin/orders/page.tsx');
  });

  // ディレクトリが存在しない場合は空配列
  it('ディレクトリが存在しない場合は空配列を返す', () => {
    const pages = findTopLevelPages(join(testDir, 'nonexistent'));
    expect(pages).toEqual([]);
  });

  // admin 直下の page.tsx（admin ダッシュボード）はスキップする
  it('admin 直下の page.tsx はトップレベルドメインページではないためスキップする', () => {
    const adminRoot = join(testDir, 'admin');
    mkdirSync(adminRoot, { recursive: true });
    writeFileSync(join(adminRoot, 'page.tsx'), 'export default function Page() {}');

    const pages = findTopLevelPages(testDir);
    expect(pages).not.toContain('src/app/admin/page.tsx');
  });

  // login/logout 等の認証ページもトップレベルドメインページとして検出する
  // （validateNavEntry 側で nav.ts エントリの要否を判定する）
  it('login/logout ページもトップレベルとして検出する', () => {
    const loginDir = join(testDir, '(buyer)', 'logout');
    mkdirSync(loginDir, { recursive: true });
    writeFileSync(join(loginDir, 'page.tsx'), 'export default function Page() {}');

    const pages = findTopLevelPages(testDir);
    expect(pages).toContain('src/app/(buyer)/logout/page.tsx');
  });
});
