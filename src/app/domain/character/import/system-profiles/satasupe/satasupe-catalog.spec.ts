// サタスペの一覧の単体テスト。
// ルールの固定の値を確かめる。
import {
  SATASUPE_DEFAULT_FUMBLE,
  SATASUPE_ENVIRONMENTS,
  SATASUPE_GIFTS,
  SATASUPE_HIDEOUT_CAPACITY,
  SATASUPE_POINT_MAX,
  SATASUPE_POWERS,
  SATASUPE_SEVERE_WOUND_LIMIT,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-catalog';

describe('サタスペのルールの固定の値（サタスペの仕様書「リソースのセクション」「能力値のセクション」「持ち物の枠」）', () => {
  it('肉体点と精神点の初期値は 10、ファンブル率の初期値は 1、重傷の境は 5、アジトの上限は 10', () => {
    expect([SATASUPE_POINT_MAX, SATASUPE_DEFAULT_FUMBLE]).toEqual(['10', '1']);
    expect([SATASUPE_SEVERE_WOUND_LIMIT, SATASUPE_HIDEOUT_CAPACITY]).toEqual([5, 10]);
  });

  it('能力値の並びは、仕様書と同じ', () => {
    expect(SATASUPE_ENVIRONMENTS.map((value) => value.name)).toEqual(['犯罪', '生活', '恋愛', '教養', '戦闘']);
    expect(SATASUPE_GIFTS.map((gift) => gift.name)).toEqual(['肉体', '精神']);
    expect(SATASUPE_POWERS.map((power) => power.name)).toEqual(['戦闘力', '反応力', '攻撃力', '破壊力']);
  });
});
