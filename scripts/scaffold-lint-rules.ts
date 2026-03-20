// Phase 2b scaffold output validation lint rules

import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Finds all domain stub files (API + UI) for validation
export function findDomainStubs(domainsDir: string): string[] {
  try {
    const domains = readdirSync(domainsDir);
    const stubs: string[] = [];
    for (const domain of domains) {
      // API stubs
      const apiIndex = join(domainsDir, domain, 'api', 'index.ts');
      try {
        statSync(apiIndex);
        stubs.push(`src/domains/${domain}/api/index.ts`);
      } catch { /* skip */ }
      // UI stubs
      const uiDir = join(domainsDir, domain, 'ui');
      try {
        const uiFiles = readdirSync(uiDir);
        for (const f of uiFiles) {
          if ((f.endsWith('.tsx') || f.endsWith('.ts')) && f !== 'index.ts') {
            stubs.push(`src/domains/${domain}/ui/${f}`);
          }
        }
      } catch { /* skip - UI dir may not exist */ }
    }
    return stubs;
  } catch {
    return [];
  }
}

// Checks if file content represents an unimplemented stub
// by looking for `throw new NotImplementedError` pattern (not in comments)
export function isStubFile(content: string): boolean {
  const lines = content.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/**')) {
      continue;
    }
    if (/throw\s+new\s+NotImplementedError/.test(trimmed)) {
      return true;
    }
  }
  return false;
}

// Finds all top-level pages under (buyer)/ and admin/ layout groups
export function findTopLevelPages(appDir: string): string[] {
  const pages: string[] = [];
  const layoutGroups = ['(buyer)', 'admin'];

  for (const group of layoutGroups) {
    const groupDir = join(appDir, group);
    let domains: string[];
    try {
      domains = readdirSync(groupDir);
    } catch {
      continue;
    }
    for (const domain of domains) {
      // Skip (samples) and other parenthesized groups inside layout groups
      if (domain.startsWith('(')) continue;
      const domainDir = join(groupDir, domain);
      try {
        if (!statSync(domainDir).isDirectory()) continue;
      } catch {
        continue;
      }
      const pageFile = join(domainDir, 'page.tsx');
      try {
        statSync(pageFile);
        pages.push(`src/app/${group}/${domain}/page.tsx`);
      } catch { /* no page.tsx */ }
    }
  }

  return pages;
}

// Validates barrel comment existence
export function validateBarrelComment(content: string, filePath: string): string[] {
  const errors: string[] = [];
  if (!content.includes('// @see barrel:')) {
    errors.push(`${filePath}: @see barrel: コメントが欠落しています`);
  }
  return errors;
}

// Validates no JSX in domain stubs
export function validateNoJsx(content: string, filePath: string): string[] {
  const errors: string[] = [];
  const lines = content.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('import ') || trimmed.startsWith('export type ') ||
        trimmed.startsWith('export interface ') || trimmed.startsWith('//')) {
      continue;
    }
    if ((/^\}?export\s+function\s+/.test(trimmed) || /\):\s*Promise</.test(trimmed)) &&
        !/return\s+</.test(trimmed) && !trimmed.includes('React.createElement')) {
      continue;
    }
    if (/return\s+</.test(trimmed) || /<[A-Z][a-zA-Z]*[\s/>]/.test(trimmed) ||
        /<(div|span|p|h[1-6]|ul|li|form|input|button|a|img|table|tr|td|th|section|article|nav|header|footer|main)[\s/>]/.test(trimmed)) {
      errors.push(`${filePath}: JSX が検出されました（ドメインスタブでは JSX 返却禁止）`);
      break;
    }
    if (trimmed.includes('React.createElement')) {
      errors.push(`${filePath}: JSX（React.createElement）が検出されました（ドメインスタブでは JSX 返却禁止）`);
      break;
    }
  }
  return errors;
}

// Validates createRouteHandler usage in new route.ts files
export function validateCreateRouteHandler(content: string, filePath: string): string[] {
  const errors: string[] = [];
  if (!content.includes('createRouteHandler')) {
    errors.push(`${filePath}: createRouteHandler が使用されていません（手書き try-catch 禁止）`);
  }
  return errors;
}

// Validates nav.ts entry exists for top-level new pages
export function validateNavEntry(pagePath: string, navContent: string): string[] {
  const errors: string[] = [];

  // Skip sample pages
  if (pagePath.includes('(samples)')) return errors;

  let layoutPrefix: string;
  let hrefPrefix: string;
  if (pagePath.startsWith('src/app/(buyer)/')) {
    layoutPrefix = 'src/app/(buyer)/';
    hrefPrefix = '/';
  } else if (pagePath.startsWith('src/app/admin/')) {
    layoutPrefix = 'src/app/admin/';
    hrefPrefix = '/admin/';
  } else {
    return errors;
  }

  const relativePath = pagePath.slice(layoutPrefix.length);
  const segments = relativePath.split('/');
  // Top-level: ["domain", "page.tsx"] → depth 1
  // Child: ["domain", "sub", "page.tsx"] → depth 2+
  if (segments.length !== 2 || segments[1] !== 'page.tsx') return errors;

  const domain = segments[0];
  const expectedHref = `${hrefPrefix}${domain}`;

  if (!navContent.includes(expectedHref)) {
    const navFile = pagePath.startsWith('src/app/(buyer)/')
      ? 'src/app/(buyer)/nav.ts'
      : 'src/app/admin/nav.ts';
    errors.push(
      `${pagePath}: nav.ts に href '${expectedHref}' のエントリがありません（${navFile} に追加してください）`,
    );
  }

  return errors;
}

// Validates barrel imports from @/infrastructure/ in API route files
export function validateBarrelImport(content: string, filePath: string): string[] {
  const errors: string[] = [];
  const lines = content.split('\n');
  for (const line of lines) {
    const match = line.match(/from\s+['"](@\/infrastructure\/[^/'"\s]+)['"]/);
    if (match) {
      const importPath = match[1];
      errors.push(
        `${filePath}: バレルインポート '${importPath}' が検出されました。直接インポート（例: '${importPath}/xxx'）に変更してください`,
      );
    }
  }
  return errors;
}

// Validates DataView wrapping when useFetch is used in new page.tsx files
export function validateDataViewUsage(content: string, filePath: string): string[] {
  const errors: string[] = [];
  if (content.includes('useFetch') && !content.includes('DataView')) {
    errors.push(`${filePath}: useFetch を使用していますが DataView でラップされていません`);
  }
  return errors;
}
