// アリアンロッド2E のスキルの説明の単体テスト。
// スキルの 1 行から、空でない値だけを名前と区切りと一緒に並べた 5 行の文を作り、コストが 0 か空なら「―」と書く処理を確かめる。
import { ar2eSkillDescriptionOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-skill-description';
import { ar2eSkill } from '@axe/testing/ar2e/ar2e-character-fixtures';

/** スキルの説明の組。名前と、期待値と、スキルの説明を作る関数へ渡す引数の並び */
interface DescriptionCase {
  readonly name: string;
  readonly expected: string;
  readonly params: Parameters<typeof ar2eSkillDescriptionOf>;
}

/**
 * 名前とコストのほかの値を空の文字にしたスキルを作る。
 *
 * @param cost コスト
 * @returns スキルの表の 1 行
 */
const skillWithCost = (cost: string) => ar2eSkill({ name: '試しの構え', cost });

describe('スキルのセクション（アリアンロッド2E の仕様書「スキルのセクション」）', () => {
  it.each<DescriptionCase>([
    {
      name: 'どの値もあるスキル',
      expected:
        '≪試しの術≫[取得元:メイジ][分類:魔術]\n' +
        '[SL:1][タイミング:メジャー][判定:魔術判定]\n' +
        '[対象:単体][射程:20m]\n' +
        '[コスト:4][使用条件:試しの条件]\n' +
        '[効果]:試しの魔法ダメージ',
      params: [
        ar2eSkill({
          name: '試しの術',
          source: 'メイジ',
          category: '魔術',
          level: '1',
          timing: 'メジャー',
          check: '魔術判定',
          target: '単体',
          range: '20m',
          cost: '4',
          requirement: '試しの条件',
          effect: '試しの魔法ダメージ',
        }),
      ],
    },
  ])('$name の説明は仕様書の形の 5 行（代表的な値）', ({ expected, params }) => {
    const actual = ar2eSkillDescriptionOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DescriptionCase>([
    { name: 'コストが「0」のスキル', expected: '≪試しの構え≫\n[コスト:―]', params: [skillWithCost('0')] },
    { name: 'コストが空の文字のスキル', expected: '≪試しの構え≫\n[コスト:―]', params: [skillWithCost('')] },
    { name: 'コストが「1」のスキル', expected: '≪試しの構え≫\n[コスト:1]', params: [skillWithCost('1')] },
  ])('$name の説明は、コストが「0」か空の文字なら「―」で、ほかは書かれたまま（境界値）', ({ expected, params }) => {
    const actual = ar2eSkillDescriptionOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DescriptionCase>([
    {
      name: '名前と SL と射程と効果だけがあるスキル',
      expected: '≪試しの技≫\n[SL:2]\n[射程:10m]\n[コスト:―]\n[効果]:試しの効果',
      params: [ar2eSkill({ name: '試しの技', level: '2', range: '10m', effect: '試しの効果' })],
    },
    {
      name: '名前と分類と判定と使用条件だけがあるスキル',
      expected: '≪試しの技≫[分類:武器]\n[判定:命中判定]\n[コスト:―][使用条件:試しの条件]',
      params: [ar2eSkill({ name: '試しの技', category: '武器', check: '命中判定', requirement: '試しの条件' })],
    },
  ])(
    '$name の説明は、空の文字の値を名前と区切りごと省き、値の残らない行を作らない（特殊ケース）',
    ({ expected, params }) => {
      const actual = ar2eSkillDescriptionOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<DescriptionCase>([
    {
      name: 'タイミングが「セットアップ/メイキング」のスキル',
      expected: '≪試しの構え≫\n[タイミング:セットアップ/メイキング]\n[コスト:―]',
      params: [ar2eSkill({ name: '試しの構え', timing: 'セットアップ/メイキング' })],
    },
    {
      name: '効果に改行のあるスキル',
      expected: '≪試しの構え≫\n[コスト:―]\n[効果]:試しの効果\n試しの続き',
      params: [ar2eSkill({ name: '試しの構え', effect: '試しの効果\n試しの続き' })],
    },
    {
      name: '分類が空白だけのスキル',
      expected: '≪試しの構え≫[分類: ]\n[コスト:―]',
      params: [ar2eSkill({ name: '試しの構え', category: ' ' })],
    },
  ])(
    '$name の説明は、タイミングも効果も空白だけの値も書かれたまま書き、効果の後ろに区切りを付けない（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = ar2eSkillDescriptionOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<DescriptionCase>([
    // 「「0」と同じ文字」を破る（数としては 0 の書き方）
    { name: 'コストが「00」のスキル', expected: '≪試しの構え≫\n[コスト:00]', params: [skillWithCost('00')] },
    // 「「0」と同じ文字」を破る（前に空白）
    { name: 'コストが「 0」のスキル', expected: '≪試しの構え≫\n[コスト: 0]', params: [skillWithCost(' 0')] },
    // 「空の文字」を破る（空白だけ）
    { name: 'コストが空白だけのスキル', expected: '≪試しの構え≫\n[コスト: ]', params: [skillWithCost(' ')] },
  ])(
    'コストが「0」か空の文字の定義の外の $name の説明は、コストを「―」にせず書かれたまま書く（エラーケース）',
    ({ expected, params }) => {
      const actual = ar2eSkillDescriptionOf(...params);
      expect(actual).toBe(expected);
    }
  );
});
