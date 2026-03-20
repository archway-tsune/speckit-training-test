#!/usr/bin/env node
// Green phase completion gate lint - runs domain:lint + red:lint
// Usage: node scripts/green-lint.mjs <path> [<path2> ...]
//
// Forwards all paths to both domain-lint and red-lint.
// Each lint script internally filters to its relevant files:
//   - domain-lint: src/domains/**/*.ts(x)
//   - red-lint: tests/**/*.test.ts, tests/**/*.spec.ts

import { execFileSync } from 'child_process';
import { resolve } from 'path';

const paths = process.argv.slice(2);
if (paths.length === 0) {
  console.log('Usage: pnpm green:lint <path> [<path2> ...]');
  console.log('No paths specified. Nothing to lint.');
  process.exit(0);
}

const scriptDir = resolve(import.meta.dirname);
let hasErrors = false;

// Run domain-lint
console.log('=== domain:lint ===');
try {
  execFileSync('node', [resolve(scriptDir, 'domain-lint.mjs'), ...paths], {
    stdio: 'inherit',
  });
} catch {
  hasErrors = true;
}

// Run red-lint
console.log('=== red:lint ===');
try {
  execFileSync('node', [resolve(scriptDir, 'red-lint.mjs'), ...paths], {
    stdio: 'inherit',
  });
} catch {
  hasErrors = true;
}

if (hasErrors) {
  console.error('\ngreen:lint FAILED. Fix errors above before proceeding.');
  process.exit(1);
} else {
  console.log('\ngreen:lint PASSED. All checks passed.');
  process.exit(0);
}
