// アリアンロッド2E のスキルのタイミングの名前の単体テスト。
// スキルのタイミングの値からタイミングの名前を決める処理と、スキルをタイミングの名前ごとに分けて並べる処理を確かめる。
import type { Ar2eSkill } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import {
  AR2E_TIMINGS,
  ar2eSkillsByTimingNameOf,
  ar2eSkillTimingNameOf,
  type Ar2eTimingSkills,
} from '@axe/domain/character/import/system-profiles/ar2e/raw-skill-heading-name';
import { ar2eSkill } from '@axe/testing/ar2e/ar2e-character-fixtures';

/** 仕様書のタイミングの並び */
const SPEC_TIMINGS = [
  '戦闘前',
  'セットアップ',
  'イニシアチブ',
  'フリー',
  'ムーブ',
  'レガシー',
  'マイナー',
  'メジャー',
  '判定の直前',
  '判定の直後',
  'DRの直前',
  'DRの直後',
  'リアクション',
  'クリンナップ',
  '戦闘不能',
  '効果参照',
  'パッシブ',
  'アイテム',
];

/** タイミングの名前の組。期待値と、タイミングの名前を決める関数へ渡す引数の並び */
interface TimingNameCase {
  readonly expected: string;
  readonly params: Parameters<typeof ar2eSkillTimingNameOf>;
}

/** 分けたスキルの組。期待値は、タイミングの名前ごとの `タイミングの名前:スキル名,スキル名` の並び */
interface TimingSkillsCase {
  readonly name: string;
  readonly expected: string[];
  readonly params: Parameters<typeof ar2eSkillsByTimingNameOf>;
}

/**
 * 名前とタイミングだけを書いたスキルを作る。
 *
 * @param name スキル名
 * @param timing タイミングの値
 * @returns スキル
 */
const skill = (name: string, timing: string): Ar2eSkill => ar2eSkill({ name, timing });

/**
 * タイミングの名前ごとのスキルを、`タイミングの名前:スキル名,スキル名` の文字にする。
 *
 * @param groups タイミングの名前ごとのスキル
 * @returns タイミングの名前ごとの文字（渡した順）
 */
const shown = (groups: readonly Ar2eTimingSkills[]): string[] =>
  groups.map((group) => `${group.timingName}:${group.skills.map((one) => one.name).join(',')}`);

describe('スキルのタイミングの名前（アリアンロッド2E の仕様書「スキルのタイミングの名前」）', () => {
  it('タイミングの並びは、仕様書の 18 個のタイミングを仕様書の順に並べたもの', () => {
    expect(SPEC_TIMINGS).toHaveLength(18);
    expect(AR2E_TIMINGS).toEqual(SPEC_TIMINGS);
  });

  it.each<TimingNameCase>(SPEC_TIMINGS.map((timing): TimingNameCase => ({ expected: timing, params: [timing] })))(
    '並びのタイミングの値 $params のタイミングの名前は、そのままの $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = ar2eSkillTimingNameOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<TimingNameCase>([
    { expected: 'セットアップ', params: ['セットアップ/メイキング'] },
    { expected: 'セットアップ', params: ['メイキング/セットアップ'] },
    { expected: '試しの時/試しの後', params: ['試しの時/メイキング/試しの後'] },
  ])(
    'タイミングの値 $params のタイミングの名前は、「メイキング」と同じ部分を除いて残りの部分を「/」でつないだ $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = ar2eSkillTimingNameOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<TimingNameCase>([
    { expected: '効果参照', params: ['メイキング'] },
    { expected: '効果参照', params: ['メイキング/メイキング'] },
    { expected: '効果参照', params: [''] },
  ])('タイミングの値 $params は残りが空なので、タイミングの名前は $expected（境界値）', ({ expected, params }) => {
    const actual = ar2eSkillTimingNameOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<TimingNameCase>([
    { expected: 'メジャー/リアクション', params: ['メジャー/リアクション'] },
    { expected: '試しの時//試しの後', params: ['試しの時//試しの後'] },
    { expected: '/', params: ['/'] },
  ])(
    'タイミングの値 $params は「メイキング」と同じ部分がないので、空の部分も残して書かれたままの $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = ar2eSkillTimingNameOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<TimingNameCase>([
    // 「「メイキング」と同じ部分」を破る（後ろに文字が続く）
    { expected: 'メイキング時', params: ['メイキング時'] },
    // 「「メイキング」と同じ部分」を破る（前に空白がある）
    { expected: ' メイキング', params: [' メイキング'] },
  ])(
    '定義の外の部分を持つタイミングの値 $params は部分を除かず、タイミングの名前は書かれたままの $expected（エラーケース）',
    ({ expected, params }) => {
      const actual = ar2eSkillTimingNameOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<TimingSkillsCase>([
    {
      name: 'タイミングが P、パッシブ、不明、M、セットアップのスキル',
      expected: ['セットアップ:e', 'パッシブ:b', 'M:d', 'P:a', '不明:c'],
      params: [
        [skill('a', 'P'), skill('b', 'パッシブ'), skill('c', '不明'), skill('d', 'M'), skill('e', 'セットアップ')],
      ],
    },
    {
      name: '仕様書の 18 個のタイミングを逆の順に持つスキル',
      expected: SPEC_TIMINGS.map((timing) => `${timing}:${timing}の技`),
      params: [[...SPEC_TIMINGS].reverse().map((timing) => skill(`${timing}の技`, timing))],
    },
  ])(
    '$name は、タイミングの名前の並びの順に分け、並びにないタイミングの名前をその後ろに文字コードの小さい順に並べる（代表的な値）',
    ({ expected, params }) => {
      const actual = shown(ar2eSkillsByTimingNameOf(...params));
      expect(actual).toEqual(expected);
    }
  );

  it.each<TimingSkillsCase>([{ name: 'スキルがない', expected: [], params: [[]] }])(
    '$name なら、分けたスキルも空の並び（境界値）',
    ({ expected, params }) => {
      const actual = shown(ar2eSkillsByTimingNameOf(...params));
      expect(actual).toEqual(expected);
    }
  );

  it.each<TimingSkillsCase>([
    {
      name: '同じタイミングの名前のスキルは、スキル名の順でなく渡した順に並べる',
      expected: ['メジャー:c,a,b'],
      params: [[skill('c', 'メジャー'), skill('a', 'メジャー'), skill('b', 'メジャー')]],
    },
    {
      name: 'タイミングの値が違ってもタイミングの名前が同じスキルは、同じタイミングの名前に渡した順で入れる',
      expected: ['セットアップ:a,c', 'メジャー:b', '効果参照:d,e'],
      params: [
        [
          skill('a', 'セットアップ/メイキング'),
          skill('b', 'メジャー'),
          skill('c', 'セットアップ'),
          skill('d', ''),
          skill('e', 'メイキング'),
        ],
      ],
    },
  ])('$name（間違えやすいケース）', ({ expected, params }) => {
    const actual = shown(ar2eSkillsByTimingNameOf(...params));
    expect(actual).toEqual(expected);
  });
});
