// サタスペの参照の名前の単体テスト。
// 武器の表の行と、セルまでの見出しの道を作る処理を確かめる。
import { SatasupeWeapon } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import {
  weaponCellPath,
  weaponRowsOf,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-reference-names';

/**
 * 武器を作る。
 *
 * @param values 武器の値（ないものは空）
 * @returns 武器
 */
const weapon = (values: Partial<SatasupeWeapon>): SatasupeWeapon => ({
  place: 'worn',
  name: '',
  accuracy: '',
  damage: '',
  range: '',
  notes: '',
  critical: null,
  ...values,
});

/**
 * 武器の表の行の名前を並べる。
 *
 * @param weapons 武器
 * @returns 行の名前の並び
 */
const rowNamesOf = (weapons: readonly SatasupeWeapon[]): string[] => weaponRowsOf(weapons).map((row) => row.rowName);

describe('サタスペの武器の行の名前（仕様書「サタスペのシートのデータから作る見出しの名前」）', () => {
  it.each([
    ['武器がない', [], []],
    ['重ならない名前は、そのまま', ['拳銃', 'バット'], ['拳銃', 'バット']],
    ['改行を半角の空白にし、全角の英数字と記号を半角にする', ['ＡＫ\n47（改）', 'a\r\nb\rc'], ['AK 47(改)', 'a b c']],
  ])('%s', (_case, names, expected) => {
    expect(rowNamesOf(names.map((name) => weapon({ name })))).toEqual(expected);
  });

  it.each([
    ['命中', { accuracy: '9' }],
    ['ダメージ', { damage: '+6' }],
    ['射程', { range: '格闘' }],
    ['特殊機能', { notes: '両手' }],
  ])('名称が同じで %s の違う武器は、2 つ目の行の名前に番号を付ける', (_case, values) => {
    const base = { name: 'トカレフ', accuracy: '7', damage: '+5', range: '射撃', notes: '' };
    expect(rowNamesOf([weapon(base), weapon({ ...base, ...values })])).toEqual(['トカレフ', 'トカレフ(2)']);
  });

  it.each([
    ['半角にすると同じになる名前', 'ＡＫ', 'AK', ['AK', 'AK(2)']],
    ['改行を空白にすると同じになる名前', 'a\nb', 'a b', ['a b', 'a b(2)']],
    ['前後の空白だけが違う名前', 'A', ' A', ['A', 'A(2)']],
  ])('%s で値の違う武器は、番号を付ける', (_case, first, second, expected) => {
    expect(rowNamesOf([weapon({ name: first, accuracy: '7' }), weapon({ name: second, accuracy: '8' })])).toEqual(
      expected
    );
  });
});

describe('サタスペの武器の欄の行のまとめ方（仕様書「サタスペの武器の欄」）', () => {
  it('名称と、命中・ダメージ・射程・特殊機能が全部同じ武器は、置き場所が違っても 1 行にまとめ、最初の武器を行にする', () => {
    const values = { name: 'トカレフ', accuracy: '7', damage: '+5', range: '射撃', notes: '必殺11', critical: 11 };
    const worn = weapon({ ...values, place: 'worn' });
    const hideout = weapon({ ...values, place: 'hideout' });
    expect(weaponRowsOf([worn, hideout])).toEqual([{ weapon: worn, rowName: 'トカレフ' }]);
  });

  it('前後の空白や全角だけが違う名称も、行の名前が同じになれば 1 行にまとめる', () => {
    const weapons = [weapon({ name: 'ＡＫ', accuracy: '7' }), weapon({ name: 'AK ', accuracy: '7' })];
    expect(rowNamesOf(weapons)).toEqual(['AK']);
  });

  it('命中などの値は、書かれたままで比べる（前後の空白だけが違っても、まとめない）', () => {
    expect(rowNamesOf([weapon({ name: 'A', accuracy: '7' }), weapon({ name: 'A', accuracy: ' 7' })])).toEqual([
      'A',
      'A(2)',
    ]);
  });

  it('まとめた行は、まとめた武器のうち最初のもののシートの順に並べ、番号は行の順に付ける', () => {
    const weapons = [
      weapon({ name: 'A', accuracy: '7' }),
      weapon({ name: 'B', accuracy: '7' }),
      weapon({ name: 'A', accuracy: '7' }),
      weapon({ name: 'A', accuracy: '9' }),
      weapon({ name: 'B', accuracy: '7' }),
    ];
    expect(rowNamesOf(weapons)).toEqual(['A', 'B', 'A(2)']);
  });

  it('名前が空の武器も、値が同じならまとめ、値が違えば番号を付けずに並べる', () => {
    expect(rowNamesOf([weapon({ accuracy: '7' }), weapon({ accuracy: '7' }), weapon({ accuracy: '8' })])).toEqual([
      '',
      '',
    ]);
  });
});

describe('サタスペの武器の表のセルまでの見出しの道（仕様書「サタスペの攻撃の見出しのかたまり」）', () => {
  it('武器の欄、行の名前、列の名前の順に並べる', () => {
    expect(weaponCellPath('トカレフ(2)', '命中')).toEqual(['武器', 'トカレフ(2)', '命中']);
  });
});
