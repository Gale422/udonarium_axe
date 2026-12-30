import { ar2eSkillsByTimingOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-skill-timing';
import { ar2eSkill } from '@axe/testing/ar2e/ar2e-character-fixtures';

describe('タイミングの見出しの名前（アリアンロッド2E の仕様書「タイミングの見出しの名前」）', () => {
  it.each([
    ['メジャー', 'メジャー'],
    ['セットアップ/メイキング', 'セットアップ'],
    ['メイキング/ムーブ/マイナー', 'ムーブ/マイナー'],
    ['メイキングの後', 'メイキングの後'],
    ['メイキング', '効果参照'],
    ['', '効果参照'],
  ])('タイミングが「%s」のスキルの見出しの名前は「%s」', (timing, name) => {
    const skill = ar2eSkill({ name: '試しの技', timing });
    expect(ar2eSkillsByTimingOf([skill])).toEqual([{ name, items: [skill] }]);
  });

  it('見出しを仕様書の順に並べ、並びにない見出しを後ろに置く', () => {
    const names = [
      ...['戦闘前', 'セットアップ', 'イニシアチブ', 'フリー', 'ムーブ', 'レガシー', 'マイナー', 'メジャー'],
      ...['判定の直前', '判定の直後', 'DRの直前', 'DRの直後', 'リアクション', 'クリンナップ', '戦闘不能'],
      ...['効果参照', 'パッシブ', 'アイテム', '試しの前'],
    ];
    const skills = names.map((timing) => ar2eSkill({ name: '試しの技', timing })).reverse();
    expect(ar2eSkillsByTimingOf(skills).map((group) => group.name)).toEqual(names);
  });

  it('名前のないスキルは除く（アリアンロッド2E の仕様書「スキルのセクション」「スキル一覧の見出し」）', () => {
    expect(ar2eSkillsByTimingOf([ar2eSkill({ timing: 'メジャー', effect: '試しの効果' })])).toEqual([]);
  });
});
