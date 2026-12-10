// サタスペの参照の名前の単体テスト。
// まとめた武器の並びから、武器のグループの名前を決める処理を確かめる。
import type { SatasupeMergedWeapon } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-merged-weapons';
import { satasupeWeaponGroupNamesOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-reference-names';

/**
 * 名称の並びから、名称のほかの値がどれも違うまとめた武器の並びを作る。
 *
 * @param names 名称の並び
 * @returns まとめた武器の並び（名称の並びと同じ数と順）
 */
const mergedWeaponsOf = (names: readonly string[]): SatasupeMergedWeapon[] =>
  names.map((name, index) => ({
    name,
    accuracy: String(index + 1),
    damage: '+5',
    range: '射撃',
    notes: '',
    critical: '',
  }));

describe('サタスペの武器のグループの名前（サタスペの仕様書「名称の改行と番号」「武器のセクション」）', () => {
  it.each([
    ['武器がなければ、名前もない', [], []],
    ['重ならない名称は、そのまま名前にする', ['試しの銃', '試しの刀'], ['試しの銃', '試しの刀']],
    [
      '同じ名称の 2 つ目から、名称の後ろに (2) から順に番号を付ける',
      ['試しの銃', '試しの銃', '試しの銃'],
      ['試しの銃', '試しの銃(2)', '試しの銃(3)'],
    ],
    [
      '名前の違う武器が間にあっても、まとめた武器の並びの順に名称ごとに数え、名称は書かれたまま比べる',
      ['試しの銃', '試しの刀', '試しの銃', '試しの銃 ', '試しの銃'],
      ['試しの銃', '試しの刀', '試しの銃(2)', '試しの銃 ', '試しの銃(3)'],
    ],
    [
      '番号を付けた名前と同じ名称の武器があっても、名称ごとに数える',
      ['試しの銃', '試しの銃(2)', '試しの銃'],
      ['試しの銃', '試しの銃(2)', '試しの銃(2)'],
    ],
  ])('%s', (_case, names, expected) => {
    expect(satasupeWeaponGroupNamesOf(mergedWeaponsOf(names))).toEqual(expected);
  });
});
