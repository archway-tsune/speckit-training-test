import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, resolve } from 'path';
import {
  validateNoBrowserDialog,
  validateNoUseRouter,
  validateNoNextLink,
  validateNoDynamicImport,
  validateNoUseFetchInUi,
} from '../../../../scripts/domain-lint-rules';

function collectFiles(dir: string): string[] {
  const files: string[] = [];
  const abs = resolve(dir);
  try {
    for (const entry of readdirSync(abs, { recursive: true })) {
      const full = join(abs, String(entry));
      if (/\.(ts|tsx)$/.test(full)) {
        try {
          if (statSync(full).isFile()) files.push(full);
        } catch { /* stat failure - skip file */ }
      }
    }
  } catch { /* directory not found - return empty */ }
  return files;
}

describe('既存サンプルコードの false positive 検証', () => {
  let sampleFiles: { path: string; content: string }[];

  beforeEach(() => {
    const samplesDir = resolve(__dirname, '../../../../src/samples/domains');
    const files = collectFiles(samplesDir);
    sampleFiles = files.map((f) => ({
      path: f.replace(resolve(__dirname, '../../../..') + '/', '').replace(resolve(__dirname, '../../../..') + '\\', '').replace(/\\/g, '/'),
      content: readFileSync(f, 'utf-8'),
    }));
  });

  it('サンプルドメインコードに false positive がないこと', () => {
    const allErrors: string[] = [];
    for (const { path, content } of sampleFiles) {
      allErrors.push(
        ...validateNoBrowserDialog(content, path),
        ...validateNoUseRouter(content, path),
        ...validateNoNextLink(content, path),
        ...validateNoDynamicImport(content, path),
        ...validateNoUseFetchInUi(content, path),
      );
    }
    expect(allErrors).toEqual([]);
  });
});
