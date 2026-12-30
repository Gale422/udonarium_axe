import { numberField, resourceField, textField } from '@axe/domain/character/import/sheet-import-piece-field';

describe('項目の値と初期値（仕様書「シートの取り込みの仕様書」）', () => {
  it.each([
    ['a', 'a'],
    [' ', ' '],
    ['', '片手'],
  ])('初期値が「片手」のテキストの項目は、値 %j なら %j になる', (value, expected) => {
    expect(textField('装備', value, '片手').value).toBe(expected);
  });

  it.each([
    ['5', '5'],
    [' -3 ', ' -3 '],
    ['', '1'],
    ['5点', '1'],
  ])('初期値が 1 の数値の項目は、値 %j なら %j になる', (value, expected) => {
    expect(numberField('CL', value, undefined, '1').value).toBe(expected);
  });

  it('リソースの項目は、数でない現在値と最大値だけを空にする', () => {
    expect(resourceField('HP', '3', '不明')).toMatchObject({ current: '3', max: '' });
    expect(resourceField('HP', '不明', ' 8')).toMatchObject({ current: '', max: ' 8' });
  });
});
