// 神我狩の特性とタレントの説明の単体テスト。
// 特性とタレントの 1 行から、名称と取得元、タイミングと距離と対象、コストと制限、効果の 4 行を、
// 空でない値だけを名前と区切りと一緒に並べた文にする処理を確かめる。
import type { KamigakariTalent } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import { kamigakariTalentDescriptionOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-talent-description';

/** 特性とタレントの説明の組。名前と、期待値と、説明を作る関数へ渡す引数の並び */
interface DescriptionCase {
  readonly name: string;
  readonly expected: string;
  readonly params: Parameters<typeof kamigakariTalentDescriptionOf>;
}

/** 特性とタレントの、名前のほかの値 */
type TalentValues = Partial<Omit<KamigakariTalent, 'name'>>;

/**
 * 架空の特性とタレントの表の 1 行を作る。
 *
 * @param name 名前
 * @param values 名前のほかの値。書かない値は空の文字
 * @returns 特性とタレントの表の 1 行
 */
const talentOf = (name: string, values: TalentValues = {}): KamigakariTalent => ({
  name,
  timing: '',
  range: '',
  target: '',
  cost: '',
  limit: '',
  effect: '',
  source: '',
  ...values,
});

/** 名前のほかの全部の値が空でない、特性とタレントの値 */
const FULL_VALUES: TalentValues = {
  timing: '攻撃',
  range: '武器',
  target: '単体',
  cost: '霊紋1',
  limit: '1/T',
  effect: '[物D]に+2する。',
  source: 'メイン',
};

describe('特性とタレントのセクション（神我狩の仕様書「特性とタレントのセクション」）', () => {
  it.each<DescriptionCase>([
    {
      name: '全部の値がある特性とタレント',
      expected:
        '≪試しの一撃≫[取得元:メイン]\n[タイミング:攻撃][距離:武器][対象:単体]\n[コスト:霊紋1][制限:1/T]\n[効果]:[物D]に+2する。',
      params: [talentOf('試しの一撃', FULL_VALUES)],
    },
  ])('$name の説明は、仕様書の形の 4 行の「…」に値を書いた文（代表的な値）', ({ expected, params }) => {
    const actual = kamigakariTalentDescriptionOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DescriptionCase>([
    {
      name: '名前のほかの値が全部空の文字の特性とタレント',
      expected: '≪試しの名残≫',
      params: [talentOf('試しの名残')],
    },
  ])('$name の説明は、名称だけの 1 行（境界値）', ({ expected, params }) => {
    const actual = kamigakariTalentDescriptionOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DescriptionCase>([
    {
      name: '効果が 2 行の特性とタレント',
      expected:
        '≪試しの残心≫[取得元:メイン]\n[タイミング:攻撃][距離:武器][対象:単体]\n[コスト:霊紋1][制限:1/T]\n[効果]:1 行目の効果。\r\n2 行目の効果。',
      params: [talentOf('試しの残心', { ...FULL_VALUES, effect: '1 行目の効果。\r\n2 行目の効果。' })],
    },
  ])('$name の説明は、値の中の改行を書かれたまま残した文（特殊ケース）', ({ expected, params }) => {
    const actual = kamigakariTalentDescriptionOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DescriptionCase>([
    {
      name: '取得元と距離と制限が空の文字の特性とタレント',
      expected: '≪試しの備え≫\n[タイミング:攻撃][対象:単体]\n[コスト:霊紋1]\n[効果]:[物D]に+2する。',
      params: [talentOf('試しの備え', { ...FULL_VALUES, source: '', range: '', limit: '' })],
    },
    {
      name: 'タイミングと距離と対象が空の文字の特性とタレント',
      expected: '≪試しの知恵≫[取得元:メイン]\n[コスト:霊紋1][制限:1/T]\n[効果]:[物D]に+2する。',
      params: [talentOf('試しの知恵', { ...FULL_VALUES, timing: '', range: '', target: '' })],
    },
    {
      name: 'コストと制限と効果が空の文字の特性とタレント',
      expected: '≪試しの構え≫[取得元:メイン]\n[タイミング:攻撃][距離:武器][対象:単体]',
      params: [talentOf('試しの構え', { ...FULL_VALUES, cost: '', limit: '', effect: '' })],
    },
  ])(
    '$name の説明は、空の値を名前と区切りごと省き、値の残らない行を作らない文（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = kamigakariTalentDescriptionOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<DescriptionCase>([
    {
      name: '取得元と制限が空白だけの特性とタレント',
      expected:
        '≪試しの技≫[取得元: ]\n[タイミング:攻撃][距離:武器][対象:単体]\n[コスト:霊紋1][制限: ]\n[効果]:[物D]に+2する。',
      params: [talentOf('試しの技', { ...FULL_VALUES, source: ' ', limit: ' ' })],
    },
  ])(
    '$name の説明は、空白だけの値も空でない値なので、名前と区切りを付けて残した文（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = kamigakariTalentDescriptionOf(...params);
      expect(actual).toBe(expected);
    }
  );
});
