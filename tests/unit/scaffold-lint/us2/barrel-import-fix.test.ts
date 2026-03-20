import { describe, it, expect, beforeEach } from 'vitest';
import type {} from '@/contracts/catalog';
import { readFileSync, readdirSync, statSync } from 'fs';
import { resolve, join } from 'path';

const ROOT = resolve(__dirname, '../../../..');
const API_DIR = resolve(ROOT, 'src/app/api');

/** src/app/api/ 配下の全 route.ts を再帰的に収集 */
function findAllRouteFiles(dir: string): string[] {
  const routes: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      routes.push(...findAllRouteFiles(fullPath));
    } else if (entry === 'route.ts') {
      routes.push(fullPath);
    }
  }
  return routes;
}

const BARREL_IMPORT_PATTERN = /from\s+['"]@\/infrastructure\/(?:auth|repositories)['"]/;
const DIRECT_AUTH_PATTERN = /from\s+['"]@\/infrastructure\/auth\/session['"]/;

describe('既存 API ルートのバレルインポート修正', () => {
  let routeFiles: string[];

  beforeEach(() => {
    routeFiles = findAllRouteFiles(API_DIR);
  });

  describe('AC-1: バレルインポートが直接インポートに置換されている (FR-003〜FR-006)', () => {
    it('全 API ルートに @/infrastructure/auth や @/infrastructure/repositories のバレルインポートが存在しない', () => {
      const violations: string[] = [];
      for (const file of routeFiles) {
        const content = readFileSync(file, 'utf-8');
        const relPath = file.replace(ROOT, '').replace(/\\/g, '/');
        if (BARREL_IMPORT_PATTERN.test(content)) {
          violations.push(relPath);
        }
      }
      expect(violations).toEqual([]);
    });

    it('auth を使用する API ルートは @/infrastructure/auth/session から直接インポートしている', () => {
      const authRoutes = [
        'src/app/api/auth/login/route.ts',
        'src/app/api/auth/logout/route.ts',
        'src/app/api/auth/session/route.ts',
      ];
      for (const route of authRoutes) {
        const content = readFileSync(resolve(ROOT, route), 'utf-8');
        expect(content, `${route} should import from @/infrastructure/auth/session`).toMatch(
          DIRECT_AUTH_PATTERN,
        );
      }
    });
  });
});
