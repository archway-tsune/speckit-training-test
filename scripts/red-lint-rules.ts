// TDD Red phase test quality lint rules
// Validates test files conform to speckit.implement.md quality rules

// Check if a line is suppressed by a preceding "red-lint-disable <ruleId>" comment
// Usage: place "// red-lint-disable E1" on the line immediately before the target line
export function isRuleSuppressed(lines: string[], lineIndex: number, ruleId: string): boolean {
  let prevIdx = lineIndex - 1;
  while (prevIdx >= 0 && lines[prevIdx].trim() === '') {
    prevIdx--;
  }
  if (prevIdx < 0) return false;
  const prevLine = lines[prevIdx].trim();
  return prevLine.startsWith('//') && prevLine.includes(`red-lint-disable`) && prevLine.includes(ruleId);
}

// Check if file is an E2E test
function isE2eFile(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/');
  return /tests\/e2e\//.test(normalized) || /\.spec\.ts$/.test(normalized);
}

// Strip comment lines (// and /* */ blocks) from content
function stripComments(content: string): string {
  // Remove block comments
  let result = content.replace(/\/\*[\s\S]*?\*\//g, (match) =>
    match.replace(/[^\n]/g, ' ')
  );
  // Remove single-line comments but keep line structure
  result = result.replace(/\/\/.*$/gm, '');
  return result;
}

// P1: toThrow(NotImplementedError), P2: toThrow(/未実装/)
export function validateNoThrowNotImplemented(content: string, filePath: string): string[] {
  const errors: string[] = [];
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

// P3: bare toThrow() without arguments (excluding .not.toThrow())
export function validateNoBareToThrow(content: string, filePath: string): string[] {
  const errors: string[] = [];
  const stripped = stripComments(content);
  const lines = stripped.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Match .toThrow() but not .not.toThrow()
    if (/\.toThrow\(\s*\)/.test(line) && !/\.not\.toThrow\(\s*\)/.test(line)) {
      errors.push(`[P3] ${filePath}:${i + 1} - 引数なし toThrow() は禁止です。具体的なエラークラスを指定してください`);
    }
  }

  return errors;
}

// P4: test name contains "未実装"
export function validateNoUnimplementedName(content: string, filePath: string): string[] {
  const errors: string[] = [];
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

// R1: beforeEach must exist (domain tests only)
export function validateBeforeEach(content: string, filePath: string): string[] {
  const normalized = filePath.replace(/\\/g, '/');
  // Skip E2E tests
  if (/e2e[/]/.test(normalized)) {
    return [];
  }
  // Only apply to domain test directories (*/us<N>/)
  if (!/\/us\d+\//.test(normalized)) {
    return [];
  }

  // Skip files that only have it.each (no regular it/test calls)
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

// R2: must import from @/contracts/ or @/domains/ (domain tests only)
export function validateContractImport(content: string, filePath: string): string[] {
  const normalized = filePath.replace(/\\/g, '/');
  // Skip E2E tests
  if (/e2e[/]/.test(normalized)) {
    return [];
  }
  // Only apply to domain test directories (*/us<N>/)
  if (!/\/us\d+\//.test(normalized)) {
    return [];
  }
  if (/from\s+['"]@\/(samples\/)?contracts\//.test(content) || /from\s+['"]@\/(samples\/)?domains\//.test(content)) {
    return [];
  }
  return [`[R2] ${filePath} - @/contracts/ または @/domains/ からの import が見つかりません`];
}

// F1-F3: file placement rules
export function validateFilePlacement(filePath: string): string[] {
  const normalized = filePath.replace(/\\/g, '/');

  // F1: unit tests under */tests/unit/domains/ must follow domains/<domain>/us<N>/ pattern
  // Anchor-free to support both tests/unit/ and src/samples/tests/unit/
  if (/tests\/unit\/domains\//.test(normalized)) {
    if (!/tests\/unit\/domains\/[^/]+\/us\d+\//.test(normalized)) {
      return [`[F1] ${filePath} - 単体テストは tests/unit/domains/<domain>/us<N>/ に配置してください`];
    }
    return [];
  }

  // F2: integration tests under */tests/integration/domains/ must follow domains/<domain>/us<N>/ pattern
  if (/tests\/integration\/domains\//.test(normalized)) {
    if (!/tests\/integration\/domains\/[^/]+\/us\d+\//.test(normalized)) {
      return [`[F2] ${filePath} - 統合テストは tests/integration/domains/<domain>/us<N>/ に配置してください`];
    }
    return [];
  }

  // F3: e2e tests must match tests/e2e/<domain>-us<N>.spec.ts
  if (/tests\/e2e\//.test(normalized)) {
    if (!/tests\/e2e\/[^/]+-us\d+\.spec\.ts$/.test(normalized)) {
      return [`[F3] ${filePath} - E2E テストは tests/e2e/<domain>-us<N>.spec.ts の命名規約に従ってください`];
    }
    return [];
  }

  return [];
}

// P7: conditional assertion - expect inside if block
export function validateNoConditionalAssertion(content: string, filePath: string): string[] {
  const errors: string[] = [];
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  let ifDepth = 0;
  let inIfContext = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/\bif\s*\(/.test(line)) {
      inIfContext = true;
      // Inline expect on the same line as if: if (cond) expect(...)
      if (/\bexpect\s*\(/.test(line)) {
        errors.push(`[P7] ${filePath}:${i + 1} - if ブロック内の expect は禁止です。条件分岐なしでアサーションしてください`);
      }
    } else if (ifDepth > 0 && /\bexpect\s*\(/.test(line)) {
      errors.push(`[P7] ${filePath}:${i + 1} - if ブロック内の expect は禁止です。条件分岐なしでアサーションしてください`);
    }
    // Count braces to track if block boundaries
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

// P5: it.todo/describe.todo, P6: it.skip/test.skip/describe.skip
export function validateNoTodoSkip(content: string, filePath: string): string[] {
  const errors: string[] = [];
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

// E1: page.goto() must be followed by waitForLoadState('networkidle')
export function validateE2eGotoNetworkidle(content: string, filePath: string): string[] {
  if (!isE2eFile(filePath)) return [];
  const errors: string[] = [];
  const rawLines = content.split('\n');
  const stripped = stripComments(content);
  const lines = stripped.split('\n');

  for (let i = 0; i < lines.length; i++) {
    if (/page\.goto\(/.test(lines[i])) {
      if (isRuleSuppressed(rawLines, i, 'E1')) continue;
      // Find next non-empty line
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

// E2: page.waitForTimeout() is prohibited
export function validateE2eNoWaitForTimeout(content: string, filePath: string): string[] {
  if (!isE2eFile(filePath)) return [];
  const errors: string[] = [];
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

// E3: expect(page).xxx must have explicit timeout (page-level assertions only)
export function validateE2eExpectTimeout(content: string, filePath: string): string[] {
  if (!isE2eFile(filePath)) return [];
  const errors: string[] = [];
  const lines = content.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Only target page-level assertions: expect(page) or expect(newPage)
    // Exclude locator assertions: expect(page.locator(...)), expect(page.getByRole(...)) etc.
    if (/expect\((?:page|newPage)\)/.test(line)) {
      if (isRuleSuppressed(lines, i, 'E3')) continue;
      if (!/timeout:/.test(line)) {
        errors.push(`[E3] ${filePath}:${i + 1} - expect(page...) には timeout 指定が必要です（{ timeout: 0 } または { timeout: 5000 }）`);
      }
    }
  }

  return errors;
}

// E4: page.request.<method>() is prohibited in E2E tests
export function validateE2eNoApiRequest(content: string, filePath: string): string[] {
  if (!isE2eFile(filePath)) return [];
  const errors: string[] = [];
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
