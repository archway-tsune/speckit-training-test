import { describe, it, expect } from 'vitest';
import { validateNoJsx } from '../../../../scripts/scaffold-lint-rules';

describe('validateNoJsx', () => {
  it('NotImplementedError のみの関数はエラーなし', () => {
    const content = `export function getProducts() { throw new NotImplementedError('catalog', 'getProducts'); }
export function createProduct() { throw new NotImplementedError('catalog', 'createProduct'); }`;
    const errors = validateNoJsx(content, 'src/domains/catalog/api/index.ts');
    expect(errors).toHaveLength(0);
  });

  it('JSX（タグ構文）を含む関数はエラーを返す', () => {
    const content = `export function getProducts() { return <div>Products</div>; }`;
    const errors = validateNoJsx(content, 'src/domains/catalog/api/index.ts');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('JSX');
  });

  it('React.createElement を含む関数はエラーを返す', () => {
    const content = `export function getProducts() { return React.createElement('div', null, 'Products'); }`;
    const errors = validateNoJsx(content, 'src/domains/catalog/api/index.ts');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('JSX');
  });

  it('import 文中の型パラメータの < はエラーにならない', () => {
    const content = `import type { GetProductsOutput } from '@/contracts/catalog';
export function getProducts(_rawInput: unknown, _context: CatalogContext): Promise<GetProductsOutput> {
  throw new NotImplementedError('catalog', 'getProducts');
}`;
    const errors = validateNoJsx(content, 'src/domains/catalog/api/index.ts');
    expect(errors).toHaveLength(0);
  });
});
