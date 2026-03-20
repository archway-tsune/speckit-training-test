import { describe, it, expect, beforeEach } from 'vitest';
import { validateNoBrowserDialog } from '../../../../scripts/domain-lint-rules';

describe('validateNoBrowserDialog', () => {
  let uiFilePath: string;

  beforeEach(() => {
    uiFilePath = 'src/domains/catalog/ui/ProductList.tsx';
  });

  it('window.confirm() を検出する', () => {
    const content = `const ok = window.confirm('削除しますか？');`;
    const errors = validateNoBrowserDialog(content, uiFilePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('[D1]');
    expect(errors[0]).toContain(':1');
  });

  it('window.alert() を検出する', () => {
    const content = `window.alert('完了しました');`;
    const errors = validateNoBrowserDialog(content, uiFilePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('[D1]');
  });

  it('window.prompt() を検出する', () => {
    const content = `const name = window.prompt('名前を入力');`;
    const errors = validateNoBrowserDialog(content, uiFilePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('[D1]');
  });

  it('コメント内の window.confirm は検出しない', () => {
    const content = `// window.confirm('これはコメント');
const x = 1;`;
    const errors = validateNoBrowserDialog(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });

  it('ConfirmDialog の使用は検出しない（false positive なし）', () => {
    const content = `import { ConfirmDialog } from '@/components/feedback';
export function DeleteButton() { return <ConfirmDialog />; }`;
    const errors = validateNoBrowserDialog(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });

  it('ui/ 以外のドメインファイルでは検出しない', () => {
    const content = `const ok = window.confirm('test');`;
    const errors = validateNoBrowserDialog(content, 'src/domains/catalog/api/index.ts');
    expect(errors).toHaveLength(0);
  });

  it('違反がない場合は空配列を返す', () => {
    const content = `export function ProductList() { return null; }`;
    const errors = validateNoBrowserDialog(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });
});
