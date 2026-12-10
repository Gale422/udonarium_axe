// サタスペのまとめた武器の単体テスト。
// 名称と命中とダメージと射程と特殊機能が全部同じ武器の持ち物を 1 つにし、特殊機能から必殺を読む処理を確かめる。
import type { SatasupeBelonging } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-belongings';
import type { SatasupeWeapon } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import {
  type SatasupeMergedWeapon,
  satasupeMergedWeaponsOf,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-merged-weapons';

/** まとめるかを比べる値 */
type ComparedValues = Omit<SatasupeWeapon, 'storage'>;

/** 比べる値の土台 */
const BASE: ComparedValues = { name: '試しの銃', accuracy: '7', damage: '+5', range: '射撃', notes: '暗器' };

/**
 * 武器の持ち物を作る。持ち物の名称は表の行の名称と同じにし、渡さない値は土台の値にする。
 *
 * @param values 表の行の値（保管を渡さなければ空の文字）
 * @returns 武器の持ち物
 */
const weapon = (values: Partial<SatasupeWeapon> = {}): SatasupeBelonging<SatasupeWeapon> => {
  const row: SatasupeWeapon = { storage: '', ...BASE, ...values };
  return { name: row.name, row };
};

/**
 * 比べる値をそのまま持ち、必殺が空の文字のまとめた武器を作る。
 *
 * @param values 名称と命中とダメージと射程と特殊機能
 * @returns まとめた武器
 */
const mergedOf = (values: ComparedValues): SatasupeMergedWeapon => ({ ...values, critical: '' });

/** まとめた武器の組。組の名前と、期待値と、武器の持ち物をまとめる関数へ渡す引数の並び */
interface MergedWeaponsCase {
  /** テストの名前に出す組の名前 */
  readonly name: string;
  readonly expected: SatasupeMergedWeapon[];
  readonly params: Parameters<typeof satasupeMergedWeaponsOf>;
}

/**
 * 土台の持ち物と、まとめるかを比べる値の 1 つだけを土台と違えた持ち物をまとめる組を作る。
 *
 * @param name 違えた値の名前
 * @param values 土台と違えた値
 * @returns 2 つの持ち物を別々のまとめた武器にする組
 */
const differentValueCaseOf = (name: string, values: Partial<ComparedValues>): MergedWeaponsCase => ({
  name,
  expected: [mergedOf(BASE), mergedOf({ ...BASE, ...values })],
  params: [[weapon(), weapon(values)]],
});

/** まとめるかを比べる 5 つの値ごとの、その値だけを土台と違えた持ち物の組 */
const DIFFERENT_VALUE_CASES: readonly MergedWeaponsCase[] = [
  differentValueCaseOf('名称', { name: '試しの銃 ' }),
  differentValueCaseOf('命中', { accuracy: ' 7' }),
  differentValueCaseOf('ダメージ', { damage: '+6' }),
  differentValueCaseOf('射程', { range: '格闘' }),
  differentValueCaseOf('特殊機能', { notes: '' }),
];

/**
 * 特殊機能のほかは土台の値の武器の持ち物を 1 つだけ並べる。
 *
 * @param notes 特殊機能
 * @returns 武器の持ち物の並び
 */
const weaponsWithNotes = (notes: string): SatasupeBelonging<SatasupeWeapon>[] => [weapon({ notes })];

/** 必殺の組。期待値と、武器の持ち物を並べる関数へ渡す引数の並び */
interface CriticalCase {
  readonly expected: string;
  readonly params: Parameters<typeof weaponsWithNotes>;
}

describe('サタスペのまとめた武器（サタスペの仕様書「名称の改行と番号」「武器のセクション」）', () => {
  it('名称と命中とダメージと射程と特殊機能が全部同じ持ち物は、保管が違っても 1 つにまとめ、保管を持たない', () => {
    const weapons = [weapon({ storage: '' }), weapon({ storage: 'アジト' }), weapon({ storage: '乗物' })];
    expect(satasupeMergedWeaponsOf(weapons)).toStrictEqual([mergedOf(BASE)]);
  });

  it('まとめるかを比べる値は、仕様書の 5 つ', () => {
    expect(DIFFERENT_VALUE_CASES.map(({ name }) => name)).toEqual(['名称', '命中', 'ダメージ', '射程', '特殊機能']);
  });

  it.each(DIFFERENT_VALUE_CASES)(
    '$name だけが違う持ち物は、まとめずに別のまとめた武器にする（境界値）',
    ({ expected, params }) => {
      const actual = satasupeMergedWeaponsOf(...params);
      expect(actual).toStrictEqual(expected);
    }
  );

  it('名称は 1 行の値にした名称で比べ、表の行の名称の改行だけが違う持ち物はまとめる', () => {
    const lineBroken = { name: '試しの 銃', row: { ...BASE, storage: '', name: '試しの\n銃' } };
    const spaced = { name: '試しの 銃', row: { ...BASE, storage: '', name: '試しの 銃' } };
    const merged = satasupeMergedWeaponsOf([lineBroken, spaced]);
    expect(merged).toStrictEqual([mergedOf({ ...BASE, name: '試しの 銃' })]);
  });

  it('値をつないだ文字が同じになる持ち物も、値が違えばまとめない', () => {
    const merged = satasupeMergedWeaponsOf([
      weapon({ name: '試しの', accuracy: '銃7' }),
      weapon({ name: '試しの銃', accuracy: '7' }),
    ]);
    expect(merged).toHaveLength(2);
  });

  it('まとめた武器は、まとめた持ち物のうち最初のもののシートの順に並べる', () => {
    const weapons = [
      weapon(),
      weapon({ name: '試しの刀' }),
      weapon({ storage: 'アジト' }),
      weapon({ accuracy: '9' }),
      weapon({ name: '試しの刀' }),
    ];
    expect(satasupeMergedWeaponsOf(weapons)).toStrictEqual([
      mergedOf(BASE),
      mergedOf({ ...BASE, name: '試しの刀' }),
      mergedOf({ ...BASE, accuracy: '9' }),
    ]);
  });

  it('武器の持ち物がなければ、まとめた武器もない', () => {
    expect(satasupeMergedWeaponsOf([])).toEqual([]);
  });
});

describe('サタスペのまとめた武器の必殺（サタスペの仕様書「武器のセクション」）', () => {
  it.each<CriticalCase>([
    { expected: '12', params: ['必殺12'] },
    { expected: '12', params: ['暗器、必殺12'] },
    { expected: '10', params: ['超遠、必殺10、両手'] },
  ])('特殊機能 $params の必殺は $expected（代表的な値）', ({ expected, params }) => {
    const actual = satasupeMergedWeaponsOf(weaponsWithNotes(...params))[0].critical;
    expect(actual).toBe(expected);
  });

  it.each<CriticalCase>([
    { expected: '9', params: ['必殺9'] },
    { expected: '12', params: ['必殺12・試しの機能'] },
  ])('特殊機能 $params の必殺は $expected（境界値）', ({ expected, params }) => {
    const actual = satasupeMergedWeaponsOf(weaponsWithNotes(...params))[0].critical;
    expect(actual).toBe(expected);
  });

  it.each<CriticalCase>([
    { expected: '12', params: ['必殺12必殺13'] },
    { expected: '12', params: ['必殺12、必殺10'] },
    { expected: '012', params: ['必殺012'] },
  ])('特殊機能 $params の必殺は $expected（間違えやすいケース）', ({ expected, params }) => {
    const actual = satasupeMergedWeaponsOf(weaponsWithNotes(...params))[0].critical;
    expect(actual).toBe(expected);
  });

  it.each<CriticalCase>([
    // 「「必殺」がある」を破る（空の文字）
    { expected: '', params: [''] },
    // 「「必殺」がある」を破る
    { expected: '', params: ['両手'] },
    // 「「必殺」のすぐ後ろ」を破る（空白を挟む）
    { expected: '', params: ['必殺 12'] },
    // 「半角の数字」を破る（全角の数字）
    { expected: '', params: ['必殺１２'] },
    // 「最初の「必殺」」を破る（数字が続くのは 2 つ目の「必殺」）
    { expected: '', params: ['必殺なし、必殺12'] },
  ])('定義の外の特殊機能 $params の必殺は $expected（エラーケース）', ({ expected, params }) => {
    const actual = satasupeMergedWeaponsOf(weaponsWithNotes(...params))[0].critical;
    expect(actual).toBe(expected);
  });
});
