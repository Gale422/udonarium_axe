// 中間の形の項目の作り方の単体テスト。
// どのゲームも知らない、数・文字・長文・リソースの項目を、中間の形で作る処理を確かめる。
import { noteFieldOf, numberFieldOf, resourceFieldOf, textFieldOf } from '@axe/domain/character/import/imported-fields';

describe('中間の形の項目の作り方（仕様書「欄の項目の設定」）', () => {
  it.each([
    ['数値', numberFieldOf('攻撃力', 5), { label: '攻撃力', value: 5, kind: 'number' }],
    ['値のない数値', numberFieldOf('攻撃力', null), { label: '攻撃力', value: '', kind: 'number' }],
    ['テキスト', textFieldOf('性別', '女'), { label: '性別', value: '女', kind: 'text' }],
    ['長文', noteFieldOf('メモ', '1行目\n2行目'), { label: 'メモ', value: '1行目\n2行目', kind: 'note' }],
  ])('%s の項目は、名前・値・種類だけを持つ', (_kind, field, expected) => {
    expect(field).toEqual(expected);
  });

  it.each([
    ['現在値と最大値が違う', 3, 10, { label: '肉体点', value: 3, kind: 'number', resource: { max: 10 } }],
    ['値がない', null, null, { label: '肉体点', value: '', kind: 'number', resource: { max: null } }],
  ])('リソースの項目は、項目の値を現在値に、最大値をリソースの値に置く（%s）', (_case, current, max, expected) => {
    expect(resourceFieldOf('肉体点', current, max)).toEqual(expected);
  });

  it.each([
    ['数値', numberFieldOf('移動力', 8, { unit: 'm' })],
    ['テキスト', textFieldOf('名前', 'a', { unit: 'm' })],
    ['長文', noteFieldOf('メモ', 'a', { unit: 'm' })],
    ['リソース', resourceFieldOf('HP', 1, 1, { unit: 'm' })],
  ])('%s の項目に、渡した設定を付ける', (_kind, field) => {
    expect(field.settings).toEqual({ unit: 'm' });
  });

  it('設定を渡さないときは、設定の項目そのものを作らない', () => {
    expect('settings' in numberFieldOf('攻撃力', 5)).toBe(false);
  });
});
