import { withNameNumbers } from '@axe/domain/character/import/sheet-import-name-numbers';

describe('名前の番号（ゲームの仕様書の、同じ名前の 2 つ目から番号を付ける決まり）', () => {
  it.each([
    [
      ['剣', '盾', '剣', '盾', '剣'],
      ['剣', '盾', '剣(2)', '盾(2)', '剣(3)'],
    ],
    [
      ['A', ' A', 'a'],
      ['A', ' A', 'a'],
    ],
  ])('%j の行の名前は %j になり、名前のほかの値は変わらない', (names, expected) => {
    const rows = names.map((name, index) => ({ name, memo: `${index}` }));
    expect(withNameNumbers(rows)).toEqual(expected.map((name, index) => ({ name, memo: `${index}` })));
  });
});
