/**
 * Phase 2b scaffold output validation lint script (CLI entry point)
 *
 * Validation logic is in scaffold-lint-rules.ts (for unit testing).
 * This file duplicates the logic for CLI execution without build step.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { resolve, join, relative } from 'node:path';

function validateBarrelComment(content, filePath) {
  const errors = [];
  if (!content.includes('// @see barrel:')) {
    errors.push(`${filePath}: @see barrel: コメントが欠落しています`);
  }
  return errors;
}

function validateNoJsx(content, filePath) {
  const errors = [];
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

function validateCreateRouteHandler(content, filePath) {
  const errors = [];
  if (!content.includes('createRouteHandler')) {
    errors.push(`${filePath}: createRouteHandler が使用されていません（手書き try-catch 禁止）`);
  }
  return errors;
}

function validateNavEntry(pagePath, navContent) {
  const errors = [];
  if (pagePath.includes('(samples)')) return errors;

  let layoutPrefix;
  let hrefPrefix;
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

function validateBarrelImport(content, filePath) {
  const errors = [];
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

function validateDataViewUsage(content, filePath) {
  const errors = [];
  if (content.includes('useFetch') && !content.includes('DataView')) {
    errors.push(`${filePath}: useFetch を使用していますが DataView でラップされていません`);
  }
  return errors;
}

function findDomainStubs() {
  const domainsDir = resolve(process.cwd(), 'src/domains');
  try {
    const domains = readdirSync(domainsDir);
    const stubs = [];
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

function findTopLevelPages() {
  const appDir = resolve(process.cwd(), 'src/app');
  const pages = [];
  const layoutGroups = ['(buyer)', 'admin'];

  for (const group of layoutGroups) {
    const groupDir = join(appDir, group);
    let domains;
    try {
      domains = readdirSync(groupDir);
    } catch {
      continue;
    }
    for (const domain of domains) {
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

function getNewFiles() {
  try {
    const output = execSync('git diff --diff-filter=A HEAD --name-only', {
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    return output.trim().split('\n').filter(Boolean);
  } catch {
    return [];
  }
}

const allErrors = [];
let checkedCount = 0;

// Check if file content represents an unimplemented stub
// by looking for `throw new NotImplementedError` pattern (not in comments)
function isStubFile(content) {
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

// 1. Domain stub validation (only for files containing throw new NotImplementedError)
const domainStubs = findDomainStubs();
for (const file of domainStubs) {
  const content = readFileSync(resolve(process.cwd(), file), 'utf-8');
  if (!isStubFile(content)) continue;
  allErrors.push(...validateBarrelComment(content, file));
  allErrors.push(...validateNoJsx(content, file));
  checkedCount++;
}

// 2. Barrel import validation for all API route files
function findApiRouteFiles(dir) {
  const routes = [];
  try {
    const entries = readdirSync(dir);
    for (const entry of entries) {
      const fullPath = join(dir, entry);
      try {
        if (statSync(fullPath).isDirectory()) {
          routes.push(...findApiRouteFiles(fullPath));
        } else if (entry === 'route.ts') {
          const relativePath = relative(resolve(process.cwd()), fullPath).replace(/\\/g, '/');
          if (relativePath.startsWith('src/app/api/') && !relativePath.includes('(samples)')) {
            routes.push(relativePath);
          }
        }
      } catch { /* skip */ }
    }
  } catch { /* skip */ }
  return routes;
}

const apiRouteDir = resolve(process.cwd(), 'src/app/api');
const allApiRoutes = findApiRouteFiles(apiRouteDir);
for (const file of allApiRoutes) {
  const content = readFileSync(resolve(process.cwd(), file), 'utf-8');
  const barrelErrors = validateBarrelImport(content, file);
  allErrors.push(...barrelErrors);
  if (barrelErrors.length > 0) checkedCount++;
}

// 3. New file validation (createRouteHandler, DataView)
const newFiles = getNewFiles();

const newRoutes = newFiles.filter(f =>
  f.startsWith('src/app/api/') && f.endsWith('/route.ts') &&
  !f.includes('(samples)')
);
for (const file of newRoutes) {
  const content = readFileSync(resolve(process.cwd(), file), 'utf-8');
  allErrors.push(...validateCreateRouteHandler(content, file));
  checkedCount++;
}

const newPages = newFiles.filter(f =>
  (f.startsWith('src/app/(buyer)/') || f.startsWith('src/app/admin/')) &&
  f.endsWith('/page.tsx')
);
for (const file of newPages) {
  const content = readFileSync(resolve(process.cwd(), file), 'utf-8');
  allErrors.push(...validateDataViewUsage(content, file));
  checkedCount++;
}

// 4. Nav.ts entry validation for top-level pages
const buyerNavPath = resolve(process.cwd(), 'src/app/(buyer)/nav.ts');
const adminNavPath = resolve(process.cwd(), 'src/app/admin/nav.ts');
let buyerNavContent = '';
let adminNavContent = '';
try { buyerNavContent = readFileSync(buyerNavPath, 'utf-8'); } catch { /* skip */ }
try { adminNavContent = readFileSync(adminNavPath, 'utf-8'); } catch { /* skip */ }

// Merge newPages with filesystem-discovered top-level pages (deduplicated)
const fsPages = findTopLevelPages();
const allTopLevelPages = [...new Set([...newPages, ...fsPages])];

// Pages that should not require nav.ts entries (auth/utility pages)
const navExcludedPages = ['login', 'logout', 'forbidden', 'checkout'];

// Check if a domain is still a stub (has NotImplementedError in api/index.ts)
function isDomainStub(domainName) {
  const apiPath = resolve(process.cwd(), 'src/domains', domainName, 'api', 'index.ts');
  try {
    const content = readFileSync(apiPath, 'utf-8');
    return isStubFile(content);
  } catch {
    return true; // domain doesn't exist yet → treat as stub
  }
}

for (const file of allTopLevelPages) {
  // Extract domain segment and skip excluded pages
  const segments = file.replace(/^src\/app\/(buyer|\(buyer\)|admin)\//, '').split('/');
  if (navExcludedPages.includes(segments[0])) continue;

  // Skip nav.ts check for domains that are still stubs (not yet implemented)
  if (isDomainStub(segments[0])) continue;

  const navContent = file.startsWith('src/app/(buyer)/') ? buyerNavContent : adminNavContent;
  allErrors.push(...validateNavEntry(file, navContent));
}

if (allErrors.length > 0) {
  console.error(`\nscaffold-lint: ${allErrors.length} error(s) found (${checkedCount} files checked)\n`);
  for (const err of allErrors) {
    console.error(`  - ${err}`);
  }
  console.error('');
  process.exit(1);
} else {
  console.log(`\nscaffold-lint: all rules passed (${checkedCount} files checked)\n`);
}
