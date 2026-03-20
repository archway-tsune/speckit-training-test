import { describe, it, expect, beforeEach } from 'vitest';
import { validateNoJsx } from '../../../../scripts/scaffold-lint-rules';

describe('UI スタブの JSX 禁止検証', () => {
  let uiPath: string;

  beforeEach(() => {
    uiPath = 'src/domains/catalog/ui/ProductList.tsx';
  });

  it('JSX（タグ構文）を含む UI スタブはエラーを返す (AC-2-1, FR-002)', () => {
    const content = 'export function ProductList() { return <div>Products</div>; }';
    const errors = validateNoJsx(content, uiPath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('JSX');
  });

  it('NotImplementedError のみの UI スタブはエラーなし (AC-2-2)', () => {
    const content = `// @see barrel: Layout (@/components)
export function ProductList() { throw new NotImplementedError('catalog', 'ProductList'); }`;
    const errors = validateNoJsx(content, uiPath);
    expect(errors).toHaveLength(0);
  });

  it('React.createElement を含む UI スタブはエラーを返す (FR-002)', () => {
    const content = "export function ProductList() { return React.createElement('div', null, 'Products'); }";
    const errors = validateNoJsx(content, uiPath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('JSX');
  });
});
