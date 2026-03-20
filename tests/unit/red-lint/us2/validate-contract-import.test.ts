import { describe, it, expect } from 'vitest';
import { validateContractImport } from '../../../../scripts/red-lint-rules';

describe('validateContractImport', () => {
  it('@/contracts/ も @/domains/ もない場合はエラーを返す', () => {
    const content = `import { describe } from 'vitest';
import { something } from '../helpers';`;
    const errors = validateContractImport(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('@/contracts/');
  });

  it('@/contracts/ からの import がある場合はエラーなし', () => {
    const content = `import { GetProductsOutputSchema } from '@/contracts/catalog';`;
    const errors = validateContractImport(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(0);
  });

  it('@/domains/ からの import がある場合はエラーなし', () => {
    const content = `import { getProducts } from '@/domains/catalog/api';`;
    const errors = validateContractImport(content, 'tests/unit/catalog/us1/test.ts');
    expect(errors).toHaveLength(0);
  });

  it('E2E テストファイルはスキップする（R2 は単体・統合のみ）', () => {
    const content = `import { test, expect } from '@playwright/test';`;
    const errors = validateContractImport(content, 'tests/e2e/catalog-us1.spec.ts');
    expect(errors).toHaveLength(0);
  });
});
