#!/usr/bin/env node
// Domain implementation code quality lint - CLI entry point
// Usage: node scripts/domain-lint.mjs <path> [<path2> ...]

import { readFileSync, statSync, readdirSync } from 'fs';
import { join, resolve, relative } from 'path';

// --- Helper functions ---

function stripComments(content) {
  let result = content.replace(/\/\*[\s\S]*?\*\//g, (match) =>
    match.replace(/[^\n]/g, ' ')
  );
  result = result.replace(/\/\/.*$/gm, '');
  return result;
}

function isUiFile(filePath) {
  const normalized = filePath.replace(/\\/g, '/');
  return /\/domains\/[^/]+\/ui\//.test(normalized);
}

function isDomainFile(filePath) {
  const normalized = filePath.replace(/\\/g, '/');
  return /\/domains\//.test(normalized);
}

// --- Validation functions ---

// D1: window.confirm / window.alert / window.prompt in domains/*/ui/
function validateNoBrowserDialog(content, filePath) {
  if (!isUiFile(filePath)) return [];
  const errors = [];
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (/window\.(confirm|alert|prompt)\s*\(/.test(lines[i])) {
      errors.push(`[D1] ${filePath}:${i + 1} - window.confirm/alert/prompt は禁止です。@/components/feedback の ConfirmDialog 等を使用してください`);
    }
  }
  return errors;
}

// D2: useRouter in domains/*/ui/
function validateNoUseRouter(content, filePath) {
  if (!isUiFile(filePath)) return [];
  const errors = [];
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (/\buseRouter\b/.test(lines[i])) {
      errors.push(`[D2] ${filePath}:${i + 1} - useRouter は禁止です。コールバック props を使用してください`);
    }
  }
  return errors;
}

// D3: next/link import in domains/*/ui/
function validateNoNextLink(content, filePath) {
  if (!isUiFile(filePath)) return [];
  const errors = [];
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (/from\s+['"]next\/link['"]/.test(lines[i])) {
      errors.push(`[D3] ${filePath}:${i + 1} - next/link の import は禁止です。コールバック props を使用してください`);
    }
  }
  return errors;
}

// D4: Raw HTML form elements in domains/*/ui/
const RAW_FORM_ELEMENTS = [
  { tag: 'button', component: 'Button' },
  { tag: 'input', component: 'TextInput' },
  { tag: 'textarea', component: 'TextArea' },
  { tag: 'select', component: 'Select' },
];

const EXCLUDED_INPUT_TYPES = /type=["'](hidden|checkbox|radio)["']/;

function validateNoRawFormElements(content, filePath) {
  if (!isUiFile(filePath)) return [];
  const errors = [];
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const { tag, component } of RAW_FORM_ELEMENTS) {
      const regex = new RegExp(`<${tag}[\\s/>]`);
      if (regex.test(line)) {
        if (tag === 'input' && EXCLUDED_INPUT_TYPES.test(line)) {
          continue;
        }
        errors.push(`[D4] ${filePath}:${i + 1} - 素の <${tag}> は禁止です。@/components の ${component} コンポーネントを使用してください`);
      }
    }
  }
  return errors;
}

// S1: require() / dynamic import() in domains/
function validateNoDynamicImport(content, filePath) {
  if (!isDomainFile(filePath)) return [];
  const errors = [];
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/\brequire\s*\(/.test(line)) {
      errors.push(`[S1] ${filePath}:${i + 1} - require() は禁止です。静的 import を使用してください`);
    }
    if (/\bimport\s*\(/.test(line) && !/^\s*import\s+/.test(line)) {
      errors.push(`[S1] ${filePath}:${i + 1} - 動的 import() は禁止です。静的 import を使用してください`);
    }
  }
  return errors;
}

// S2: useFetch in domains/*/ui/
function validateNoUseFetchInUi(content, filePath) {
  if (!isUiFile(filePath)) return [];
  const errors = [];
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (/\buseFetch\b/.test(lines[i])) {
      errors.push(`[S2] ${filePath}:${i + 1} - useFetch はドメイン UI コンポーネント内では禁止です。page.tsx で使用してください`);
    }
  }
  return errors;
}

// --- CLI ---

function collectFiles(targetPath) {
  const files = [];
  const abs = resolve(targetPath);
  try {
    const stat = statSync(abs);
    if (stat.isFile() && /\.(ts|tsx)$/.test(abs)) {
      files.push(abs);
    } else if (stat.isDirectory()) {
      for (const entry of readdirSync(abs, { recursive: true })) {
        const full = join(abs, entry);
        if (/\.(ts|tsx)$/.test(full)) {
          try {
            if (statSync(full).isFile()) files.push(full);
          } catch {}
        }
      }
    }
  } catch (e) {
    console.error(`Warning: ${targetPath} not found`);
  }
  return files;
}

function lintFile(filePath) {
  const content = readFileSync(filePath, 'utf-8');
  const relPath = relative(resolve('.'), filePath).replace(/\\/g, '/');
  const errors = [
    ...validateNoBrowserDialog(content, relPath),
    ...validateNoUseRouter(content, relPath),
    ...validateNoNextLink(content, relPath),
    ...validateNoRawFormElements(content, relPath),
    ...validateNoDynamicImport(content, relPath),
    ...validateNoUseFetchInUi(content, relPath),
  ];
  return errors;
}

// Main
const paths = process.argv.slice(2);
if (paths.length === 0) {
  console.log('Usage: pnpm domain:lint <path> [<path2> ...]');
  console.log('No paths specified. Nothing to lint.');
  process.exit(0);
}

let allErrors = [];
for (const p of paths) {
  const files = collectFiles(p);
  for (const f of files) {
    allErrors.push(...lintFile(f));
  }
}

if (allErrors.length > 0) {
  for (const err of allErrors) {
    console.error(err);
  }
  console.error(`\n${allErrors.length} error(s) found. Exit code: 1`);
  process.exit(1);
} else {
  console.log('All checks passed. Exit code: 0');
  process.exit(0);
}
