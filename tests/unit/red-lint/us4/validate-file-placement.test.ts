import { describe, it, expect } from 'vitest';
import { validateFilePlacement } from '../../../../scripts/red-lint-rules';

describe('validateFilePlacement', () => {
  describe('unit tests (F1)', () => {
    it('tests/unit/domains/<domain>/us<N>/ に配置されたファイルはエラーなし', () => {
      const errors = validateFilePlacement('tests/unit/domains/catalog/us1/create-product.test.ts');
      expect(errors).toHaveLength(0);
    });

    it('tests/unit/domains/<domain>/ 直下（us<N>/ なし）はエラーを返す', () => {
      const errors = validateFilePlacement('tests/unit/domains/catalog/create-product.test.ts');
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain('F1');
    });

    it('tests/unit/domains/ 直下のファイルはエラーを返す', () => {
      const errors = validateFilePlacement('tests/unit/domains/domain-specific-errors.test.ts');
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain('F1');
    });
  });

  describe('integration tests (F2)', () => {
    it('tests/integration/domains/<domain>/us<N>/ に配置されたファイルはエラーなし', () => {
      const errors = validateFilePlacement('tests/integration/domains/catalog/us1/catalog-api.test.ts');
      expect(errors).toHaveLength(0);
    });

    it('tests/integration/domains/<domain>/ 直下（us<N>/ なし）はエラーを返す', () => {
      const errors = validateFilePlacement('tests/integration/domains/catalog/api.test.ts');
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain('F2');
    });
  });

  describe('e2e tests (F3)', () => {
    it('tests/e2e/<domain>-us<N>.spec.ts に配置されたファイルはエラーなし', () => {
      const errors = validateFilePlacement('tests/e2e/catalog-us1.spec.ts');
      expect(errors).toHaveLength(0);
    });

    it('tests/e2e/ で命名規約に従わないファイルはエラーを返す', () => {
      const errors = validateFilePlacement('tests/e2e/catalog.spec.ts');
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain('F3');
    });
  });

  describe('サンプルテスト (F1)', () => {
    it('src/samples/tests/unit/domains/<domain>/us<N>/ に配置されたファイルはエラーなし', () => {
      const errors = validateFilePlacement('src/samples/tests/unit/domains/catalog/us1/create-product.test.ts');
      expect(errors).toHaveLength(0);
    });

    it('src/samples/tests/unit/domains/<domain>/ 直下（us<N>/ なし）はエラーを返す', () => {
      const errors = validateFilePlacement('src/samples/tests/unit/domains/catalog/create-product.test.ts');
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain('F1');
    });
  });

  describe('サンプルテスト (F2)', () => {
    it('src/samples/tests/integration/domains/<domain>/us<N>/ に配置されたファイルはエラーなし', () => {
      const errors = validateFilePlacement('src/samples/tests/integration/domains/catalog/us1/catalog-api.test.ts');
      expect(errors).toHaveLength(0);
    });

    it('src/samples/tests/integration/domains/<domain>/ 直下（us<N>/ なし）はエラーを返す', () => {
      const errors = validateFilePlacement('src/samples/tests/integration/domains/catalog/api.test.ts');
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain('F2');
    });
  });

  describe('サンプルテスト (F3)', () => {
    it('src/samples/tests/e2e/<domain>-us<N>.spec.ts に配置されたファイルはエラーなし', () => {
      const errors = validateFilePlacement('src/samples/tests/e2e/catalog-us1.spec.ts');
      expect(errors).toHaveLength(0);
    });

    it('src/samples/tests/e2e/ で命名規約に従わないファイルはエラーを返す', () => {
      const errors = validateFilePlacement('src/samples/tests/e2e/catalog.spec.ts');
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain('F3');
    });
  });

  describe('F1 対象外（非ドメインテスト）', () => {
    it('tests/unit/components/ はエラーなし', () => {
      const errors = validateFilePlacement('tests/unit/components/hooks/useFetch.test.ts');
      expect(errors).toHaveLength(0);
    });

    it('tests/unit/foundation/ はエラーなし', () => {
      const errors = validateFilePlacement('tests/unit/foundation/auth/session.test.ts');
      expect(errors).toHaveLength(0);
    });

    it('tests/unit/infrastructure/ はエラーなし', () => {
      const errors = validateFilePlacement('tests/unit/infrastructure/store.test.ts');
      expect(errors).toHaveLength(0);
    });

    it('tests/unit/red-lint/ はエラーなし', () => {
      const errors = validateFilePlacement('tests/unit/red-lint/us1/validate-no-throw.test.ts');
      expect(errors).toHaveLength(0);
    });

    it('tests/unit/domain-lint/ はエラーなし', () => {
      const errors = validateFilePlacement('tests/unit/domain-lint/us1/validate-no-browser-dialog.test.ts');
      expect(errors).toHaveLength(0);
    });

    it('tests/unit/scaffold-lint/ はエラーなし', () => {
      const errors = validateFilePlacement('tests/unit/scaffold-lint/us4/validate-barrel-comment.test.ts');
      expect(errors).toHaveLength(0);
    });

    it('tests/unit/app/ はエラーなし', () => {
      const errors = validateFilePlacement('tests/unit/app/nav-config.test.ts');
      expect(errors).toHaveLength(0);
    });

    it('tests/unit/templates/ はエラーなし', () => {
      const errors = validateFilePlacement('tests/unit/templates/api/route-handler.test.ts');
      expect(errors).toHaveLength(0);
    });
  });
});
