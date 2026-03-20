import { describe, it, expect } from 'vitest';
import { validateCreateRouteHandler } from '../../../../scripts/scaffold-lint-rules';

describe('validateCreateRouteHandler', () => {
  it('createRouteHandler を使用している場合はエラーなし', () => {
    const content = `import { createRouteHandler } from '@/templates';
export const GET = createRouteHandler(async (session) => {
  return Response.json({ items: [] });
});`;
    const errors = validateCreateRouteHandler(content, 'src/app/api/products/route.ts');
    expect(errors).toHaveLength(0);
  });

  it('createRouteHandler を使用していない場合はエラーを返す', () => {
    const content = `export async function GET() {
  try {
    return Response.json({ items: [] });
  } catch (e) {
    return Response.json({ error: 'Internal error' }, { status: 500 });
  }
}`;
    const errors = validateCreateRouteHandler(content, 'src/app/api/products/route.ts');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('createRouteHandler');
  });
});
