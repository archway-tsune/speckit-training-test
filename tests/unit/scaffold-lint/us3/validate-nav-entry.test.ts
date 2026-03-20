import { describe, it, expect, beforeEach } from 'vitest';
import { validateNavEntry } from '../../../../scripts/scaffold-lint-rules';

describe('validateNavEntry', () => {
  let buyerNavContent: string;
  let adminNavContent: string;

  beforeEach(() => {
    buyerNavContent = `import type { NavLink } from '@/components/layout/Header';
export const buyerNavLinks: NavLink[] = [
  { label: 'カート', href: '/cart' },
];`;
    adminNavContent = `export interface NavLink { href: string; label: string; }
export const adminNavLinks: NavLink[] = [
  { label: '商品管理', href: '/admin/products' },
];`;
  });

  it('buyer トップレベルページに対応する nav.ts エントリがある場合はエラーなし', () => {
    const errors = validateNavEntry(
      'src/app/(buyer)/cart/page.tsx',
      buyerNavContent,
    );
    expect(errors).toHaveLength(0);
  });

  it('admin トップレベルページに対応する nav.ts エントリがある場合はエラーなし', () => {
    const errors = validateNavEntry(
      'src/app/admin/products/page.tsx',
      adminNavContent,
    );
    expect(errors).toHaveLength(0);
  });

  it('buyer トップレベルページに対応する nav.ts エントリがない場合はエラーを返す', () => {
    const errors = validateNavEntry(
      'src/app/(buyer)/orders/page.tsx',
      buyerNavContent,
    );
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('nav.ts');
    expect(errors[0]).toContain('/orders');
  });

  it('admin トップレベルページに対応する nav.ts エントリがない場合はエラーを返す', () => {
    const errors = validateNavEntry(
      'src/app/admin/orders/page.tsx',
      adminNavContent,
    );
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('nav.ts');
    expect(errors[0]).toContain('/admin/orders');
  });

  it('buyer 子ページ（深さ2以上）はチェック対象外でエラーなし', () => {
    const errors = validateNavEntry(
      'src/app/(buyer)/cart/checkout/page.tsx',
      buyerNavContent,
    );
    expect(errors).toHaveLength(0);
  });

  it('admin 子ページ（深さ2以上）はチェック対象外でエラーなし', () => {
    const errors = validateNavEntry(
      'src/app/admin/products/new/page.tsx',
      adminNavContent,
    );
    expect(errors).toHaveLength(0);
  });

  it('サンプルページはチェック対象外でエラーなし', () => {
    const errors = validateNavEntry(
      'src/app/(samples)/sample/(buyer)/catalog/page.tsx',
      '',
    );
    expect(errors).toHaveLength(0);
  });

  it('nav.ts が空配列でもトップレベルページがなければエラーなし', () => {
    const emptyNav = `export const buyerNavLinks: NavLink[] = [];`;
    const errors = validateNavEntry(
      'src/app/(buyer)/cart/checkout/page.tsx',
      emptyNav,
    );
    expect(errors).toHaveLength(0);
  });
});
