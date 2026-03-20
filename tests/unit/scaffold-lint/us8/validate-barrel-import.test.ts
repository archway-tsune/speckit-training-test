import { describe, it, expect, beforeEach } from 'vitest';
import { validateBarrelImport } from '../../../../scripts/scaffold-lint-rules';

describe('validateBarrelImport', () => {
  let filePath: string;

  beforeEach(() => {
    filePath = 'src/app/api/orders/route.ts';
  });

  // AC-1: バレルインポートを含む API route → 警告が出力される
  it('バレルインポート @/infrastructure/repositories を検出してエラーを返す', () => {
    const content = `import { orderRepository } from '@/infrastructure/repositories';
export const GET = createRouteHandler(async () => {});`;
    const errors = validateBarrelImport(content, filePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('バレルインポート');
    expect(errors[0]).toContain(filePath);
  });

  it('バレルインポート @/infrastructure/auth を検出してエラーを返す', () => {
    const content = `import { something } from '@/infrastructure/auth';
export const GET = createRouteHandler(async () => {});`;
    const errors = validateBarrelImport(content, filePath);
    expect(errors).toHaveLength(1);
  });

  it('ダブルクォートのバレルインポートも検出する', () => {
    const content = `import { orderRepository } from "@/infrastructure/repositories";
export const GET = createRouteHandler(async () => {});`;
    const errors = validateBarrelImport(content, filePath);
    expect(errors).toHaveLength(1);
  });

  it('複数のバレルインポートがある場合は複数のエラーを返す', () => {
    const content = `import { orderRepository } from '@/infrastructure/repositories';
import { authService } from '@/infrastructure/auth';
export const GET = createRouteHandler(async () => {});`;
    const errors = validateBarrelImport(content, filePath);
    expect(errors).toHaveLength(2);
  });

  // AC-2: 直接インポート → 警告なし
  it('直接ファイル指定 @/infrastructure/repositories/order は検出しない', () => {
    const content = `import { orderRepository } from '@/infrastructure/repositories/order';
export const GET = createRouteHandler(async () => {});`;
    const errors = validateBarrelImport(content, filePath);
    expect(errors).toHaveLength(0);
  });

  // AC-4: 直接ファイル指定（deeper path）→ 警告なし
  it('深いパス @/infrastructure/repositories/order/helpers は検出しない', () => {
    const content = `import { helper } from '@/infrastructure/repositories/order/helpers';
export const GET = createRouteHandler(async () => {});`;
    const errors = validateBarrelImport(content, filePath);
    expect(errors).toHaveLength(0);
  });

  // AC-3: API route 外のファイル → 対象外（この関数はファイル内容のみ検証するため、
  // 呼び出し側がファイルパスでフィルタする設計。関数自体はパスに関係なく検出する）

  // FR-003: エラーメッセージに対象ファイルパス・問題のインポート文・修正方法を含める
  it('エラーメッセージに修正方法が含まれる', () => {
    const content = `import { orderRepository } from '@/infrastructure/repositories';
export const GET = createRouteHandler(async () => {});`;
    const errors = validateBarrelImport(content, filePath);
    expect(errors[0]).toContain('@/infrastructure/repositories');
    expect(errors[0]).toContain('直接インポート');
  });

  // @/foundation/ や @/components/ からのバレルは対象外
  it('@/foundation/ からのインポートは検出しない', () => {
    const content = `import { validate } from '@/foundation';
export const GET = createRouteHandler(async () => {});`;
    const errors = validateBarrelImport(content, filePath);
    expect(errors).toHaveLength(0);
  });

  it('@/components/ からのインポートは検出しない', () => {
    const content = `import { Button } from '@/components';
export const GET = createRouteHandler(async () => {});`;
    const errors = validateBarrelImport(content, filePath);
    expect(errors).toHaveLength(0);
  });
});
