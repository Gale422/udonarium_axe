import { groupedByName } from '@axe/domain/character/import/grouped-by-name';

describe('名前での分け方（ゲームの仕様書の、タイミングごとに並べる決まり）', () => {
  it('名前ごとに分け、並びの順に並べ、並びにない名前は後ろに文字コードの順で置く。グループの中は元の順のまま', () => {
    const items = ['う1', 'イ1', 'ア2', 'い1', 'ア1', 'イ2'];
    expect(groupedByName(items, (item) => item[0], ['イ', 'ウ', 'ア'])).toEqual([
      { name: 'イ', items: ['イ1', 'イ2'] },
      { name: 'ア', items: ['ア2', 'ア1'] },
      { name: 'い', items: ['い1'] },
      { name: 'う', items: ['う1'] },
    ]);
  });
});
