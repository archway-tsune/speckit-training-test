import { describe, it, expect, beforeEach } from 'vitest';
import { validateNoNextLink } from '../../../../scripts/domain-lint-rules';

describe('validateNoNextLink', () => {
  let uiFilePath: string;

  beforeEach(() => {
    uiFilePath = 'src/domains/catalog/ui/ProductList.tsx';
  });

  it("from 'next/link' を検出する", () => {
    const content = `import Link from 'next/link';`;
    const errors = validateNoNextLink(content, uiFilePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('[D3]');
  });

  it('from "next/link" を検出する', () => {
    const content = `import Link from "next/link";`;
    const errors = validateNoNextLink(content, uiFilePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('[D3]');
  });

  it('コメント内の next/link import は検出しない', () => {
    const content = `// import Link from 'next/link';
const x = 1;`;
    const errors = validateNoNextLink(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });

  it('ui/ 以外のドメインファイルでは検出しない', () => {
    const content = `import Link from 'next/link';`;
    const errors = validateNoNextLink(content, 'src/domains/catalog/api/index.ts');
    expect(errors).toHaveLength(0);
  });

  it('違反がない場合は空配列を返す', () => {
    const content = `import { ProductCard } from '@/components';`;
    const errors = validateNoNextLink(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });
});
