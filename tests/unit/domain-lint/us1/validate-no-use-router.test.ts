import { describe, it, expect, beforeEach } from 'vitest';
import { validateNoUseRouter } from '../../../../scripts/domain-lint-rules';

describe('validateNoUseRouter', () => {
  let uiFilePath: string;

  beforeEach(() => {
    uiFilePath = 'src/domains/catalog/ui/ProductList.tsx';
  });

  it('useRouter の使用を検出する', () => {
    const content = `const router = useRouter();`;
    const errors = validateNoUseRouter(content, uiFilePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('[D2]');
  });

  it('コメント内の useRouter は検出しない', () => {
    const content = `// useRouter は使用禁止
const x = 1;`;
    const errors = validateNoUseRouter(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });

  it('ui/ 以外のドメインファイルでは検出しない', () => {
    const content = `const router = useRouter();`;
    const errors = validateNoUseRouter(content, 'src/domains/catalog/api/index.ts');
    expect(errors).toHaveLength(0);
  });

  it('違反がない場合は空配列を返す', () => {
    const content = `export function ProductList({ onNavigate }: Props) { return null; }`;
    const errors = validateNoUseRouter(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });
});
