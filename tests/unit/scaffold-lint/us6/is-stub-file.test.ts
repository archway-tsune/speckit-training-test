import { describe, it, expect } from 'vitest';
import { isStubFile } from '../../../../scripts/scaffold-lint-rules';

describe('isStubFile', () => {
  // AC-2 (US2): throw new NotImplementedError を含む → true
  it('throw new NotImplementedError を含むファイルはスタブと判定する', () => {
    const content = `
import { NotImplementedError } from '@/foundation/errors/domain-errors';
export function getProducts() {
  throw new NotImplementedError('catalog', 'getProducts');
}
`;
    expect(isStubFile(content)).toBe(true);
  });

  it('複数の throw new NotImplementedError を含むファイルはスタブと判定する', () => {
    const content = `
import { NotImplementedError } from '@/foundation/errors/domain-errors';
export function getProducts() {
  throw new NotImplementedError('catalog', 'getProducts');
}
export function createProduct() {
  throw new NotImplementedError('catalog', 'createProduct');
}
`;
    expect(isStubFile(content)).toBe(true);
  });

  // AC-1: throw new NotImplementedError を含まない → false
  it('実装済みファイル（NotImplementedError なし）はスタブと判定しない', () => {
    const content = `
export function getProducts() {
  return repository.findAll();
}
`;
    expect(isStubFile(content)).toBe(false);
  });

  it('JSX を含む実装済み UI ファイルはスタブと判定しない', () => {
    const content = `
export function ProductList({ products }: ProductListProps) {
  return (
    <div>
      {products.map(p => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}
`;
    expect(isStubFile(content)).toBe(false);
  });

  // AC-3: import/export のみ含む → false
  it('import { NotImplementedError } のみのファイルはスタブと判定しない', () => {
    const content = `
import { NotImplementedError } from '@/foundation/errors/domain-errors';
export function getProducts() {
  return repository.findAll();
}
`;
    expect(isStubFile(content)).toBe(false);
  });

  it('export { NotImplementedError } の re-export のみのファイルはスタブと判定しない', () => {
    const content = `
import { NotImplementedError, NotFoundError } from '@/foundation/errors/domain-errors';
export { NotImplementedError, NotFoundError };
export function getProducts() {
  return repository.findAll();
}
`;
    expect(isStubFile(content)).toBe(false);
  });

  // エッジケース: コメント内の NotImplementedError → false
  it('コメント内の NotImplementedError はスタブと判定しない', () => {
    const content = `
// throw new NotImplementedError('catalog', 'getProducts');
export function getProducts() {
  return repository.findAll();
}
`;
    expect(isStubFile(content)).toBe(false);
  });

  it('JSDoc 内の throw new NotImplementedError はスタブと判定しない', () => {
    const content = `
/**
 * 本番実装で置き換え予定。すべての関数は throw new NotImplementedError をスローする。
 */
export function getProducts() {
  return repository.findAll();
}
`;
    expect(isStubFile(content)).toBe(false);
  });

  it('空のファイルはスタブと判定しない', () => {
    expect(isStubFile('')).toBe(false);
  });
});
