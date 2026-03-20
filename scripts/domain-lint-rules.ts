// Domain implementation code quality lint rules
// Validates domain files conform to speckit.implement.md constraints

// Check if file is in domains/*/ui/ path
function isUiFile(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/');
  return /\/domains\/[^/]+\/ui\//.test(normalized);
}

// Check if file is in domains/ path
function isDomainFile(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/');
  return /\/domains\//.test(normalized);
}

// Strip comment lines (// and /* */ blocks) from content
export function stripComments(content: string): string {
  // Remove block comments
  let result = content.replace(/\/\*[\s\S]*?\*\//g, (match) =>
    match.replace(/[^\n]/g, ' ')
  );
  // Remove single-line comments but keep line structure
  result = result.replace(/\/\/.*$/gm, '');
  return result;
}

// D1: window.confirm / window.alert / window.prompt in domains/*/ui/
export function validateNoBrowserDialog(content: string, filePath: string): string[] {
  if (!isUiFile(filePath)) return [];
  const errors: string[] = [];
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
export function validateNoUseRouter(content: string, filePath: string): string[] {
  if (!isUiFile(filePath)) return [];
  const errors: string[] = [];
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
export function validateNoNextLink(content: string, filePath: string): string[] {
  if (!isUiFile(filePath)) return [];
  const errors: string[] = [];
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
const RAW_FORM_ELEMENTS: Array<{ tag: string; component: string }> = [
  { tag: 'button', component: 'Button' },
  { tag: 'input', component: 'TextInput' },
  { tag: 'textarea', component: 'TextArea' },
  { tag: 'select', component: 'Select' },
];

const EXCLUDED_INPUT_TYPES = /type=["'](hidden|checkbox|radio)["']/;

export function validateNoRawFormElements(content: string, filePath: string): string[] {
  if (!isUiFile(filePath)) return [];
  const errors: string[] = [];
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const { tag, component } of RAW_FORM_ELEMENTS) {
      const regex = new RegExp(`<${tag}[\\s/>]`);
      if (regex.test(line)) {
        // Exclude specific input types without a corresponding component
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
export function validateNoDynamicImport(content: string, filePath: string): string[] {
  if (!isDomainFile(filePath)) return [];
  const errors: string[] = [];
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
export function validateNoUseFetchInUi(content: string, filePath: string): string[] {
  if (!isUiFile(filePath)) return [];
  const errors: string[] = [];
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (/\buseFetch\b/.test(lines[i])) {
      errors.push(`[S2] ${filePath}:${i + 1} - useFetch はドメイン UI コンポーネント内では禁止です。page.tsx で使用してください`);
    }
  }
  return errors;
}
