import { describe, it, expect, beforeEach } from 'vitest';
import { validateNoRawFormElements } from '../../../scripts/domain-lint-rules';

describe('validateNoRawFormElements', () => {
  let uiFilePath: string;

  beforeEach(() => {
    uiFilePath = 'src/domains/catalog/ui/ProductList.tsx';
  });

  // AC-1: <button> 検出
  it('素の <button> タグを検出する', () => {
    const content = `return <button onClick={handleClick}>削除</button>;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('[D4]');
    expect(errors[0]).toContain('Button');
  });

  it('自己閉じ <button /> を検出する', () => {
    const content = `return <button />;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('[D4]');
  });

  // AC-2: <input> 検出
  it('素の <input> タグを検出する', () => {
    const content = `return <input type="text" value={name} />;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('[D4]');
    expect(errors[0]).toContain('TextInput');
  });

  // AC-3: <textarea> 検出
  it('素の <textarea> タグを検出する', () => {
    const content = `return <textarea rows={5}>{text}</textarea>;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('[D4]');
    expect(errors[0]).toContain('TextArea');
  });

  // AC-4: <select> 検出
  it('素の <select> タグを検出する', () => {
    const content = `return <select onChange={handleChange}><option>A</option></select>;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('[D4]');
    expect(errors[0]).toContain('Select');
  });

  // AC-5: 共通コンポーネントは検出しない
  it('<Button> コンポーネントは検出しない', () => {
    const content = `return <Button variant="danger" onClick={handleClick}>削除</Button>;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });

  it('<TextInput> コンポーネントは検出しない', () => {
    const content = `return <TextInput value={name} onChange={setName} />;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });

  it('<TextArea> コンポーネントは検出しない', () => {
    const content = `return <TextArea value={text} onChange={setText} />;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });

  it('<Select> コンポーネントは検出しない', () => {
    const content = `return <Select options={opts} onChange={setOpt} />;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });

  // AC-6: コメント内は検出しない
  it('単一行コメント内の素タグは検出しない', () => {
    const content = `// <button onClick={handleClick}>削除</button>
const x = 1;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });

  it('ブロックコメント内の素タグは検出しない', () => {
    const content = `/* <input type="text" /> */
const x = 1;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });

  // AC-7: 文字列リテラル内は検出しない（stripComments で除去されない文字列）
  // Note: 既存 D1 と同等の精度（行単位正規表現）

  // AC-8: ドメイン UI 以外は検出しない
  it('src/app/ のファイルでは検出しない', () => {
    const content = `return <button>送信</button>;`;
    const errors = validateNoRawFormElements(content, 'src/app/admin/page.tsx');
    expect(errors).toHaveLength(0);
  });

  it('src/components/ のファイルでは検出しない', () => {
    const content = `return <button>送信</button>;`;
    const errors = validateNoRawFormElements(content, 'src/components/form/Button.tsx');
    expect(errors).toHaveLength(0);
  });

  it('ドメイン api/ ファイルでは検出しない', () => {
    const content = `return <button>送信</button>;`;
    const errors = validateNoRawFormElements(content, 'src/domains/catalog/api/index.ts');
    expect(errors).toHaveLength(0);
  });

  // AC-9: 除外対象の input type
  it('<input type="hidden"> は検出しない', () => {
    const content = `return <input type="hidden" name="csrf" value={token} />;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });

  it('<input type="checkbox"> は検出しない', () => {
    const content = `return <input type="checkbox" checked={isChecked} />;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });

  it('<input type="radio"> は検出しない', () => {
    const content = `return <input type="radio" name="option" value="a" />;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });

  // 複数検出
  it('複数の素タグを同時に検出する', () => {
    const content = `return <div>
  <button>送信</button>
  <input type="text" />
  <textarea />
  <select><option>A</option></select>
</div>;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(4);
  });

  // エラーメッセージのフォーマット（FR-002）
  it('エラーメッセージにファイルパスと行番号を含む', () => {
    const content = `const x = 1;
return <button>送信</button>;`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors[0]).toContain(uiFilePath);
    expect(errors[0]).toContain(':2');
  });

  // サンプルパスでも検出する
  it('src/samples/domains/*/ui/ のファイルでも検出する', () => {
    const content = `return <button>削除</button>;`;
    const errors = validateNoRawFormElements(content, 'src/samples/domains/cart/ui/CartView.tsx');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('[D4]');
  });

  // 違反なし
  it('違反がない場合は空配列を返す', () => {
    const content = `export function ProductList() { return null; }`;
    const errors = validateNoRawFormElements(content, uiFilePath);
    expect(errors).toHaveLength(0);
  });
});
