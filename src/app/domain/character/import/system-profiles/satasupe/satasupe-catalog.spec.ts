// サタスペの一覧の単体テスト。
// 趣味の表と、ルールの固定の値を確かめる。
import {
  hobbyNameOf,
  SATASUPE_ENVIRONMENTS,
  SATASUPE_GIFTS,
  SATASUPE_HIDEOUT_CAPACITY,
  SATASUPE_POINT_MAX,
  SATASUPE_POWERS,
  SATASUPE_SEVERE_WOUND_LIMIT,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-catalog';

/** 資料「サタスペの趣味の表」の全部のマス（分野、目、名前） */
const HOBBY_TABLE: readonly (readonly [number, number, string])[] = [
  [1, 1, 'イベント'],
  [1, 2, 'アブノーマル'],
  [1, 3, 'カワイイ'],
  [1, 4, 'トンデモ'],
  [1, 5, 'マニア'],
  [1, 6, 'ヲタク'],
  [2, 1, '音楽'],
  [2, 2, '好きなタグ'],
  [2, 3, 'トレンド'],
  [2, 4, '読書'],
  [2, 5, 'パフォーマンス'],
  [2, 6, '美術'],
  [3, 1, 'アラサガシ'],
  [3, 2, 'おせっかい'],
  [3, 3, '好きなタグ'],
  [3, 4, '家事'],
  [3, 5, 'ガリ勉'],
  [3, 6, '健康'],
  [4, 1, 'アウトドア'],
  [4, 2, '工作'],
  [4, 3, 'スポーツ'],
  [4, 4, '同一のタグ'],
  [4, 5, 'ハイソ'],
  [4, 6, '旅行'],
  [5, 1, '育成'],
  [5, 2, 'サビシガリヤ'],
  [5, 3, 'ヒマツブシ'],
  [5, 4, '宗教'],
  [5, 5, '同一のタグ'],
  [5, 6, 'ワビサビ'],
  [6, 1, 'アダルト'],
  [6, 2, '飲食'],
  [6, 3, 'ギャンブル'],
  [6, 4, 'ゴシップ'],
  [6, 5, 'ファッション'],
  [6, 6, 'ハプニング'],
];

describe('サタスペの趣味の表（仕様書「サタスペの趣味の読み方」）', () => {
  it('表のマスは 6×6 の 36 個', () => {
    expect(HOBBY_TABLE).toHaveLength(36);
  });

  it.each(HOBBY_TABLE)('分野 %i、目 %i の趣味は %s', (field, roll, name) => {
    expect(hobbyNameOf(field, roll)).toBe(name);
  });

  it.each([
    [0, 1],
    [7, 1],
    [1, 0],
    [1, 7],
    [1.5, 1],
    [-1, 1],
  ])('分野 %s、目 %s のように、1〜6 の整数でないマスは引けない', (field, roll) => {
    expect(hobbyNameOf(field, roll)).toBeNull();
  });
});

describe('サタスペのルールの固定の値（仕様書「サタスペの肉体点・精神点・サイフの読み方」「サタスペの重傷の計算の欄」「サタスペの持ち物の枠」）', () => {
  it('肉体点と精神点の最大値は 10、重傷の境は 5、アジトに置ける数は 10', () => {
    expect([SATASUPE_POINT_MAX, SATASUPE_SEVERE_WOUND_LIMIT, SATASUPE_HIDEOUT_CAPACITY]).toEqual([10, 5, 10]);
  });

  it('能力値の並びは、作成画面と同じ', () => {
    expect(SATASUPE_ENVIRONMENTS.map((value) => value.name)).toEqual(['犯罪', '生活', '恋愛', '教養', '戦闘']);
    expect(SATASUPE_GIFTS.map((gift) => gift.name)).toEqual(['肉体', '精神']);
    expect(SATASUPE_POWERS.map((power) => power.name)).toEqual(['反応力', '攻撃力', '破壊力', '戦闘力']);
  });
});
