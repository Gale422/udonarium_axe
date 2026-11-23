// 中間の形の項目の作り方の単体テスト。
// どのゲームも知らない、数・文字・長文・リソース・計算の項目と、表で見せる見出しと、項目までの見出しの道を作る処理を確かめる。
import {
  calcFieldOf,
  fieldPathOf,
  noteFieldOf,
  numberFieldOf,
  resourceFieldOf,
  tableSectionOf,
  textFieldOf,
} from '@axe/domain/character/import/imported-fields';

describe('中間の形の表で見せる見出しと、項目までの見出しの道（仕様書「欄の設定の書き方」）', () => {
  it('表で見せる見出しは、表で見せる設定を付け、中の見出しを行にする', () => {
    const groups = [{ label: '刀', fields: [textFieldOf('命中', '10')] }];
    expect(tableSectionOf('武器', groups)).toEqual({ label: '武器', settings: { table: true }, groups });
  });

  it('項目までの見出しの道は、見出し、中の見出し、項目の名前の順', () => {
    expect(fieldPathOf('武器', '刀', '命中')).toEqual(['武器', '刀', '命中']);
  });
});

describe('中間の形の項目の作り方（仕様書「欄の項目の設定」「サタスペの欄の項目の設定」）', () => {
  it.each([
    ['数値', numberFieldOf('攻撃力', 5), { label: '攻撃力', value: 5, kind: 'number' }],
    ['値のない数値', numberFieldOf('攻撃力', null), { label: '攻撃力', value: '', kind: 'number' }],
    ['テキスト', textFieldOf('性別', '女'), { label: '性別', value: '女', kind: 'text' }],
    ['長文', noteFieldOf('メモ', '1行目\n2行目'), { label: 'メモ', value: '1行目\n2行目', kind: 'note' }],
  ])('%s の項目は、名前・値・種類だけを持つ', (_kind, field, expected) => {
    expect(field).toEqual(expected);
  });

  it.each([
    [
      '現在値と最大値が違う',
      3,
      10,
      { label: '肉体点', value: 3, kind: 'number', extendedType: { kind: 'resource', max: 10 } },
    ],
    [
      '値がない',
      null,
      null,
      { label: '肉体点', value: '', kind: 'number', extendedType: { kind: 'resource', max: null } },
    ],
  ])('リソースの項目は、項目の値を現在値に、最大値を広げた欄の種類に置く（%s）', (_case, current, max, expected) => {
    expect(resourceFieldOf('肉体点', current, max)).toEqual(expected);
  });

  it('計算の項目は、値を空にし、式を広げた欄の種類に置く', () => {
    expect(calcFieldOf('肉体重傷', 'min(1,max(0,6-肉体点))')).toEqual({
      label: '肉体重傷',
      value: '',
      kind: 'number',
      extendedType: { kind: 'calc', formula: 'min(1,max(0,6-肉体点))' },
    });
  });

  it.each([
    ['数値', numberFieldOf('移動力', 8, { unit: 'm' })],
    ['テキスト', textFieldOf('名前', 'a', { unit: 'm' })],
    ['長文', noteFieldOf('メモ', 'a', { unit: 'm' })],
    ['リソース', resourceFieldOf('HP', 1, 1, { unit: 'm' })],
    ['計算', calcFieldOf('合計', '1+1', { unit: 'm' })],
  ])('%s の項目に、渡した設定を付ける', (_kind, field) => {
    expect(field.settings).toEqual({ unit: 'm' });
  });

  it('設定を渡さないときは、設定の項目そのものを作らない', () => {
    expect('settings' in numberFieldOf('攻撃力', 5)).toBe(false);
  });
});
