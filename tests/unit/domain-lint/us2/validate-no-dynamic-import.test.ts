import { describe, it, expect, beforeEach } from 'vitest';
import { validateNoDynamicImport } from '../../../../scripts/domain-lint-rules';

describe('validateNoDynamicImport', () => {
  let domainFilePath: string;

  beforeEach(() => {
    domainFilePath = 'src/domains/catalog/api/index.ts';
  });

  it('require() を検出する', () => {
    const content = `const mod = require('module');`;
    const errors = validateNoDynamicImport(content, domainFilePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('[S1]');
  });

  it('動的 import() を検出する', () => {
    const content = `const mod = await import('module');`;
    const errors = validateNoDynamicImport(content, domainFilePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('[S1]');
  });

  it('requireAuth 等の変数名は検出しない', () => {
    const content = `const requireAuth = true;`;
    const errors = validateNoDynamicImport(content, domainFilePath);
    expect(errors).toHaveLength(0);
  });

  it('静的 import 文は検出しない', () => {
    const content = `import { something } from 'module';`;
    const errors = validateNoDynamicImport(content, domainFilePath);
    expect(errors).toHaveLength(0);
  });

  it('コメント内の require は検出しない', () => {
    const content = `// const mod = require('module');
const x = 1;`;
    const errors = validateNoDynamicImport(content, domainFilePath);
    expect(errors).toHaveLength(0);
  });

  it('domains/ 以外のファイルでは検出しない', () => {
    const content = `const mod = require('module');`;
    const errors = validateNoDynamicImport(content, 'src/app/page.tsx');
    expect(errors).toHaveLength(0);
  });

  it('違反がない場合は空配列を返す', () => {
    const content = `import { something } from 'module';
export function doSomething() { return true; }`;
    const errors = validateNoDynamicImport(content, domainFilePath);
    expect(errors).toHaveLength(0);
  });
});
