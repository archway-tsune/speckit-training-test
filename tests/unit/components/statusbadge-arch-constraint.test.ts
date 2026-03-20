import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '../../..');
const architecturePath = resolve(ROOT, '.specify/architecture.md');

describe('StatusBadge architecture.md 制約記載 (FR-003)', () => {
  it('StatusBadge の Description に overlay 使用時の親要素 relative 制約が記載されている', () => {
    const content = readFileSync(architecturePath, 'utf-8');
    const statusBadgeLine = content
      .split('\n')
      .find(
        (line) =>
          line.includes('StatusBadge') &&
          line.includes('| components |') &&
          line.includes('./data-display'),
      );
    expect(statusBadgeLine).toBeDefined();
    expect(statusBadgeLine).toMatch(/relative/i);
  });
});
