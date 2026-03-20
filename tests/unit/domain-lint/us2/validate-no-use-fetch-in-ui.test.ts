import { describe, it, expect, beforeEach } from 'vitest';
import { validateNoUseFetchInUi } from '../../../../scripts/domain-lint-rules';

describe('validateNoUseFetchInUi', () => {
  let uiFilePath: string;

  beforeEach(() => {
    uiFilePath = 'src/domains/catalog/ui/ProductList.tsx';
  });

  it('useFetch の使用を検出する', () => {
    const content = `const { data } = useFetch('/api/products');`;
    const errors = validateNoUseFetchInUi(content, uiFilePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('[S2]');
  });

  it('コメント内の useFetch は検出しない', () => {
    const content = `// useFetch は page.tsx のみ
const x = 1;`;
    const errors = validateNoUseFetchInUi(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });

  it('ui/ 以外のドメインファイルでは検出しない', () => {
    const content = `const { data } = useFetch('/api/products');`;
    const errors = validateNoUseFetchInUi(content, 'src/domains/catalog/api/index.ts');
    expect(errors).toHaveLength(0);
  });

  it('違反がない場合は空配列を返す', () => {
    const content = `export function ProductList({ products }: Props) { return null; }`;
    const errors = validateNoUseFetchInUi(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });
});
