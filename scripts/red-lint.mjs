#!/usr/bin/env node
// TDD Red phase test quality lint - CLI entry point
// Usage: node scripts/red-lint.mjs <path> [<path2> ...]

import { readFileSync, statSync, readdirSync } from 'fs';
import { join, resolve, relative } from 'path';

// --- Validation functions (duplicated from red-lint-rules.ts for standalone execution) ---

function isE2eFile(filePath) {
  const normalized = filePath.replace(/\\/g, '/');
  return /tests\/e2e\//.test(normalized) || /\.spec\.ts$/.test(normalized);
}

function isRuleSuppressed(lines, lineIndex, ruleId) {
  let prevIdx = lineIndex - 1;
  while (prevIdx >= 0 && lines[prevIdx].trim() === '') {
    prevIdx--;
  }
  if (prevIdx < 0) return false;
  const prevLine = lines[prevIdx].trim();
  return prevLine.startsWith('//') && prevLine.includes('red-lint-disable') && prevLine.includes(ruleId);
}

function stripComments(content) {
  let result = content.replace(/\/\*[\s\S]*?\*\//g, (match) =>
    match.replace(/[^\n]/g, ' ')
  );
  result = result.replace(/\/\/.*$/gm, '');
  return result;
}

function validateNoThrowNotImplemented(content, filePath) {
  const errors = [];
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/\.toThrow\(NotImplementedError\)/.test(line)) {
      errors.push(`[P1] ${filePath}:${i + 1} - toThrow(NotImplementedError) は禁止です。具体的な仕様ベースのアサーションを使用してください`);
    }
    if (/\.toThrow\(\/.*未実装.*\/\)/.test(line)) {
      errors.push(`[P2] ${filePath}:${i + 1} - toThrow(/未実装/) は禁止です。具体的な仕様ベースのアサーションを使用してください`);
    }
  }
  return errors;
}

function validateNoBareToThrow(content, filePath) {
  const errors = [];
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/\.toThrow\(\s*\)/.test(line) && !/\.not\.toThrow\(\s*\)/.test(line)) {
      errors.push(`[P3] ${filePath}:${i + 1} - 引数なし toThrow() は禁止です。具体的なエラークラスを指定してください`);
    }
  }
  return errors;
}

function validateNoUnimplementedName(content, filePath) {
  const errors = [];
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/(?:it|test)\s*\(.*未実装/.test(line)) {
      errors.push(`[P4] ${filePath}:${i + 1} - テスト名に「未実装」を含めることは禁止です。仕様ベースのテスト名を使用してください`);
    }
  }
  return errors;
}

function validateBeforeEach(content, filePath) {
  const normalized = filePath.replace(/\\/g, '/');
  if (/e2e[/]/.test(normalized)) {
    return [];
  }
  if (!/\/us\d+\//.test(normalized)) {
    return [];
  }
  const hasRegularIt = /(?:^|\s)it\s*\(/.test(content) || /(?:^|\s)test\s*\(/.test(content);
  const hasItEach = /it\.each/.test(content);
  if (!hasRegularIt && hasItEach) {
    return [];
  }
  if (!/beforeEach/.test(content)) {
    return [`[R1] ${filePath} - beforeEach が見つかりません。テストのセットアップに beforeEach を使用してください`];
  }
  return [];
}

function validateContractImport(content, filePath) {
  const normalized = filePath.replace(/\\/g, '/');
  if (/e2e[/]/.test(normalized)) {
    return [];
  }
  if (!/\/us\d+\//.test(normalized)) {
    return [];
  }
  if (/from\s+['"]@\/(samples\/)?contracts\//.test(content) || /from\s+['"]@\/(samples\/)?domains\//.test(content)) {
    return [];
  }
  return [`[R2] ${filePath} - @/contracts/ または @/domains/ からの import が見つかりません`];
}

function validateNoTodoSkip(content, filePath) {
  const errors = [];
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/(?:it|describe)\.todo\(/.test(line)) {
      errors.push(`[P5] ${filePath}:${i + 1} - todo() は禁止です。テストは完全な形で記述してください`);
    }
    if (/(?:it|test|describe)\.skip\(/.test(line)) {
      errors.push(`[P6] ${filePath}:${i + 1} - skip() は禁止です。不要なテストは削除してください`);
    }
  }
  return errors;
}

function validateFilePlacement(filePath) {
  const normalized = filePath.replace(/\\/g, '/');
  if (/tests\/unit\/domains\//.test(normalized)) {
    if (!/tests\/unit\/domains\/[^/]+\/us\d+\//.test(normalized)) {
      return [`[F1] ${filePath} - 単体テストは tests/unit/domains/<domain>/us<N>/ に配置してください`];
    }
    return [];
  }
  if (/tests\/integration\/domains\//.test(normalized)) {
    if (!/tests\/integration\/domains\/[^/]+\/us\d+\//.test(normalized)) {
      return [`[F2] ${filePath} - 統合テストは tests/integration/domains/<domain>/us<N>/ に配置してください`];
    }
    return [];
  }
  if (/tests\/e2e\//.test(normalized)) {
    if (!/tests\/e2e\/[^/]+-us\d+\.spec\.ts$/.test(normalized)) {
      return [`[F3] ${filePath} - E2E テストは tests/e2e/<domain>-us<N>.spec.ts の命名規約に従ってください`];
    }
    return [];
  }
  return [];
}

function validateNoConditionalAssertion(content, filePath) {
  const errors = [];
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  let ifDepth = 0;
  let inIfContext = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/\bif\s*\(/.test(line)) {
      inIfContext = true;
      if (/\bexpect\s*\(/.test(line)) {
        errors.push(`[P7] ${filePath}:${i + 1} - if ブロック内の expect は禁止です。条件分岐なしでアサーションしてください`);
      }
    } else if (ifDepth > 0 && /\bexpect\s*\(/.test(line)) {
      errors.push(`[P7] ${filePath}:${i + 1} - if ブロック内の expect は禁止です。条件分岐なしでアサーションしてください`);
    }
    if (inIfContext || ifDepth > 0) {
      const opens = (line.match(/{/g) || []).length;
      const closes = (line.match(/}/g) || []).length;
      ifDepth += opens - closes;
      if (ifDepth <= 0) {
        ifDepth = 0;
        inIfContext = false;
      }
    }
  }

  return errors;
}

function validateE2eGotoNetworkidle(content, filePath) {
  if (!isE2eFile(filePath)) return [];
  const errors = [];
  const rawLines = content.split('\n');
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (/page\.goto\(/.test(lines[i])) {
      if (isRuleSuppressed(rawLines, i, 'E1')) continue;
      let nextIdx = i + 1;
      while (nextIdx < lines.length && lines[nextIdx].trim() === '') {
        nextIdx++;
      }
      if (nextIdx >= lines.length || !/waitForLoadState/.test(lines[nextIdx])) {
        errors.push(`[E1] ${filePath}:${i + 1} - page.goto() の直後に waitForLoadState('networkidle') が必要です`);
      }
    }
  }
  return errors;
}

function validateE2eNoWaitForTimeout(content, filePath) {
  if (!isE2eFile(filePath)) return [];
  const errors = [];
  const rawLines = content.split('\n');
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (/\.waitForTimeout\(/.test(lines[i])) {
      if (isRuleSuppressed(rawLines, i, 'E2')) continue;
      errors.push(`[E2] ${filePath}:${i + 1} - waitForTimeout() は禁止です。waitForLoadState() または timeout 付き expect を使用してください`);
    }
  }
  return errors;
}

function validateE2eExpectTimeout(content, filePath) {
  if (!isE2eFile(filePath)) return [];
  const errors = [];
  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/expect\((?:page|newPage)\)/.test(line)) {
      if (isRuleSuppressed(lines, i, 'E3')) continue;
      if (!/timeout:/.test(line)) {
        errors.push(`[E3] ${filePath}:${i + 1} - expect(page...) には timeout 指定が必要です（{ timeout: 0 } または { timeout: 5000 }）`);
      }
    }
  }
  return errors;
}

function validateE2eNoApiRequest(content, filePath) {
  if (!isE2eFile(filePath)) return [];
  const errors = [];
  const rawLines = content.split('\n');
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (/page\.request\.(post|get|put|delete|fetch|patch|head)\s*\(/.test(lines[i])) {
      if (isRuleSuppressed(rawLines, i, 'E4')) continue;
      errors.push(
        `[E4] ${filePath}:${i + 1} - page.request による API 直接呼び出しは禁止です。` +
        `E2E はユーザー操作（goto/fill/click 等）のみで構成してください。` +
        `タイムアウト対処: (1) waitFor({ state: 'visible' }) 追加 → (2) globalSetup でルート warmup 済みを確認 → (3) timeout 延長`
      );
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
    if (stat.isFile() && /\.(test|spec)\.(ts|tsx)$/.test(abs)) {
      files.push(abs);
    } else if (stat.isDirectory()) {
      for (const entry of readdirSync(abs, { recursive: true })) {
        const full = join(abs, entry);
        if (/\.(test|spec)\.(ts|tsx)$/.test(full)) {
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
  // Skip lint tools' own tests (they contain prohibited patterns as test data)
  const normalized = relPath.replace(/\\/g, '/');
  if (/tests\/unit\/(red-lint|domain-lint|scaffold-lint)\//.test(normalized)) {
    return [];
  }
  const errors = [
    ...validateNoThrowNotImplemented(content, relPath),
    ...validateNoBareToThrow(content, relPath),
    ...validateNoUnimplementedName(content, relPath),
    ...validateNoTodoSkip(content, relPath),
    ...validateBeforeEach(content, relPath),
    ...validateContractImport(content, relPath),
    ...validateNoConditionalAssertion(content, relPath),
    ...validateFilePlacement(relPath),
    ...validateE2eGotoNetworkidle(content, relPath),
    ...validateE2eNoWaitForTimeout(content, relPath),
    ...validateE2eExpectTimeout(content, relPath),
    ...validateE2eNoApiRequest(content, relPath),
  ];
  return errors;
}

// Main
const paths = process.argv.slice(2);
if (paths.length === 0) {
  console.log('Usage: pnpm red:lint <path> [<path2> ...]');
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
