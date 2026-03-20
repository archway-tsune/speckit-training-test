import { describe, it, expect, beforeEach } from 'vitest';
import type {} from '@/contracts/catalog';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const ROOT = resolve(__dirname, '../../../..');

function readScript(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf-8');
}

describe('lint スクリプトのパス変換統一', () => {
  let scaffoldLint: string;
  let domainLint: string;
  let redLint: string;

  beforeEach(() => {
    scaffoldLint = readScript('scripts/scaffold-lint.mjs');
    domainLint = readScript('scripts/domain-lint.mjs');
    redLint = readScript('scripts/red-lint.mjs');
  });

  describe('AC-1/AC-2: scaffold-lint.mjs の findApiRouteFiles (FR-001, FR-002)', () => {
    it('path.relative または relative を使用してパス変換している', () => {
      // findApiRouteFiles 関数内で relative() を使用していること
      expect(scaffoldLint).toMatch(/relative\s*\(/);
    });

    it('文字列置換による脆弱なパス変換を使用していない', () => {
      // resolve(process.cwd()) + '/' のパターンが存在しないこと
      expect(scaffoldLint).not.toContain(
        "fullPath.replace(resolve(process.cwd()) + '/', '')",
      );
    });
  });

  describe('AC-3: domain-lint.mjs のパス変換 (FR-001)', () => {
    it('path.relative または relative を使用してパス変換している', () => {
      expect(domainLint).toMatch(/relative\s*\(/);
    });

    it('2段階 replace による文字列置換を使用していない', () => {
      expect(domainLint).not.toContain(
        ".replace(resolve('.') + '/', '').replace(resolve('.') + '\\\\', '')",
      );
    });
  });

  describe('AC-3: red-lint.mjs のパス変換 (FR-001)', () => {
    it('path.relative または relative を使用してパス変換している', () => {
      expect(redLint).toMatch(/relative\s*\(/);
    });

    it('2段階 replace による文字列置換を使用していない', () => {
      expect(redLint).not.toContain(
        ".replace(resolve('.') + '/', '').replace(resolve('.') + '\\\\', '')",
      );
    });
  });
});
