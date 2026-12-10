// 名前でのまとめ方の単体テスト。
// 物を、同じ名前の物ごとのまとまりに分ける決まりを確かめる。
import { groupedByName, type NamedGroup } from '@axe/domain/character/import/grouped-by-name';

/** 名前でまとめる組。名前と、期待値と、まとめる物（物の名前は 1 文字目） */
interface GroupedCase {
  readonly name: string;
  readonly expected: NamedGroup<string>[];
  readonly params: [string[]];
}

/**
 * 物の 1 文字目を、物の名前として返す。
 *
 * @param item 物
 * @returns 物の 1 文字目。空の物は空の文字
 */
const firstLetter = (item: string): string => item.slice(0, 1);

describe('名前でのまとめ方（神我狩の仕様書「特性とタレントの見出し」とアリアンロッド2E の仕様書「スキルのタイミングの名前」）', () => {
  it.each<GroupedCase>([
    {
      name: '名前の違う物と同じ物が混ざった物',
      expected: [
        { name: 'イ', items: ['イ1', 'イ2'] },
        { name: 'ア', items: ['ア1', 'ア2'] },
        { name: 'ウ', items: ['ウ1'] },
      ],
      params: [['イ1', 'ア1', 'イ2', 'ウ1', 'ア2']],
    },
  ])(
    '$name は、名前ごとのまとまりを名前の最初の物の順に並べ、まとまりの中を元の順に並べる（代表的な値）',
    ({ expected, params }) => {
      expect(groupedByName(params[0], firstLetter)).toEqual(expected);
    }
  );

  it.each<GroupedCase>([
    { name: '物がない', expected: [], params: [[]] },
    { name: '物が 1 つ', expected: [{ name: 'ア', items: ['ア1'] }], params: [['ア1']] },
    { name: '全部の物が同じ名前', expected: [{ name: 'ア', items: ['ア2', 'ア1'] }], params: [['ア2', 'ア1']] },
    {
      name: '全部の物が違う名前',
      expected: [
        { name: 'ウ', items: ['ウ1'] },
        { name: 'ア', items: ['ア1'] },
      ],
      params: [['ウ1', 'ア1']],
    },
  ])('$name なら、仕様のとおりにまとまる（境界値）', ({ expected, params }) => {
    expect(groupedByName(params[0], firstLetter)).toEqual(expected);
  });

  it.each<GroupedCase>([
    {
      name: '名前が空の文字の物も、ほかの名前と同じに 1 つのまとまりになる',
      expected: [
        { name: 'ア', items: ['ア1'] },
        { name: '', items: ['', ''] },
      ],
      params: [['ア1', '', '']],
    },
  ])('$name（間違えやすいケース）', ({ expected, params }) => {
    expect(groupedByName(params[0], firstLetter)).toEqual(expected);
  });

  it('まとめる前の物の並びは変えない', () => {
    const items = ['イ1', 'ア1', 'イ2'];
    groupedByName(items, firstLetter);
    expect(items).toEqual(['イ1', 'ア1', 'イ2']);
  });
});
