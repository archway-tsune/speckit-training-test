import { describe, it, expect } from 'vitest';
import { validateDataViewUsage } from '../../../../scripts/scaffold-lint-rules';

describe('validateDataViewUsage', () => {
  it('useFetch + DataView を使用している場合はエラーなし', () => {
    const content = `const { data, isLoading, error } = useFetch('/api/products');
return <DataView data={data} isLoading={isLoading} error={error}>{(d) => <ProductList products={d} />}</DataView>;`;
    const errors = validateDataViewUsage(content, 'src/app/(buyer)/catalog/page.tsx');
    expect(errors).toHaveLength(0);
  });

  it('useFetch を使用しているが DataView がない場合はエラーを返す', () => {
    const content = `const { data, isLoading } = useFetch('/api/products');
if (isLoading) return <Loading />;
return <ProductList products={data} />;`;
    const errors = validateDataViewUsage(content, 'src/app/(buyer)/catalog/page.tsx');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('DataView');
  });

  it('useFetch を使用していない場合はエラーなし', () => {
    const content = `export default function NewProductPage() {
  return <form><input /></form>;
}`;
    const errors = validateDataViewUsage(content, 'src/app/admin/products/new/page.tsx');
    expect(errors).toHaveLength(0);
  });
});
