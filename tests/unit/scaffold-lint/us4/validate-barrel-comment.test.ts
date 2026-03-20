import { describe, it, expect } from 'vitest';
import { validateBarrelComment } from '../../../../scripts/scaffold-lint-rules';

describe('validateBarrelComment', () => {
  it('@see barrel: コメントが存在する場合はエラーなし', () => {
    const content = `// @see barrel: Layout, Header (@/components)
/**
 * Catalog ドメイン
 */
export function getProducts() { throw new NotImplementedError('catalog', 'getProducts'); }`;
    const errors = validateBarrelComment(content, 'src/domains/catalog/api/index.ts');
    expect(errors).toHaveLength(0);
  });

  it('@see barrel: コメントが欠落している場合はエラーを返す', () => {
    const content = `/**
 * Catalog ドメイン
 */
export function getProducts() { throw new NotImplementedError('catalog', 'getProducts'); }`;
    const errors = validateBarrelComment(content, 'src/domains/catalog/api/index.ts');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('@see barrel:');
  });
});
