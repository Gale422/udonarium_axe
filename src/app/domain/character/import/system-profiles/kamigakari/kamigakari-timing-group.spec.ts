// 神我狩のタイミングのまとまりの単体テスト。
// タイミングのまとまりの名前の並びと、特性とタレントのタイミングが、タイミングと同じ名前のまとまりに入り、
// 同じ名前のまとまりがなければ「その他」のまとまりに入る決まりを確かめる。
import {
  KAMIGAKARI_TIMING_GROUP_NAMES,
  kamigakariTimingGroupNameOf,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-timing-group';

/** タイミングが入るまとまりの組。名前と、期待値と、まとまりの名前を決める関数へ渡す引数の並び */
interface GroupNameCase {
  readonly name: string;
  readonly expected: string;
  readonly params: Parameters<typeof kamigakariTimingGroupNameOf>;
}

/** 仕様書のタイミングのまとまりの名前（仕様書の順） */
const SPEC_TIMING_GROUP_NAMES: readonly string[] = ['開始', '準備', '攻撃', '防御', '終了', '特殊', '常時', 'その他'];

describe('特性とタレントの見出しのタイミングのまとまり（神我狩の仕様書「特性とタレントの見出し」）', () => {
  it('まとまりの名前の並びは、仕様書の 8 つのまとまりの名前を仕様書の順に並べたもの', () => {
    expect(KAMIGAKARI_TIMING_GROUP_NAMES).toEqual(SPEC_TIMING_GROUP_NAMES);
  });

  it.each<GroupNameCase>(
    SPEC_TIMING_GROUP_NAMES.map((groupName): GroupNameCase => ({
      name: `タイミング「${groupName}」`,
      expected: groupName,
      params: [groupName],
    }))
  )('$name は、タイミングと同じ名前のまとまりに入る（正しい値）', ({ expected, params }) => {
    expect(kamigakariTimingGroupNameOf(...params)).toBe(expected);
  });

  it.each<GroupNameCase>([{ name: '空の文字のタイミング', expected: 'その他', params: [''] }])(
    '$name は、その他のまとまりに入る（境界値）',
    ({ expected, params }) => {
      expect(kamigakariTimingGroupNameOf(...params)).toBe(expected);
    }
  );

  it.each<GroupNameCase>([
    { name: 'まとまりの名前と違うタイミング「判定直前」は、その他に入る', expected: 'その他', params: ['判定直前'] },
    {
      name: 'タイミング「開始 」は、まとまりの名前と書かれたまま同じでないので、その他に入る',
      expected: 'その他',
      params: ['開始 '],
    },
    {
      name: 'タイミング「常時/」は、まとまりの名前と書かれたまま同じでないので、その他に入る',
      expected: 'その他',
      params: ['常時/'],
    },
  ])('$name（間違えやすいケース）', ({ expected, params }) => {
    expect(kamigakariTimingGroupNameOf(...params)).toBe(expected);
  });
});
