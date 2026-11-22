/**
 * サタスペの一覧。
 *
 * ルールが決めている固定の一覧と決まった値。環境値・天分値・戦闘値の並びと名前、肉体点と精神点の最大値、
 * 重傷の境、判定のファンブル値の既定と必殺なしの必殺値、アジトに置ける数、趣味の表を持つ。キャラクターごとの値と、サイトの項目名は持たない。
 */

/** 環境値の識別子 */
export type SatasupeEnvironmentId = 'crime' | 'life' | 'love' | 'culture' | 'combat';

/** 天分値の識別子 */
export type SatasupeGiftId = 'body' | 'mind';

/** 戦闘値の識別子 */
export type SatasupePowerId = 'initiative' | 'attack' | 'destroy' | 'total';

/** 識別子と、ルールの名前 */
export interface SatasupeNamed<Id extends string> {
  readonly id: Id;
  readonly name: string;
}

/** 環境値の名前 */
export const SATASUPE_ENVIRONMENT_NAMES: Readonly<Record<SatasupeEnvironmentId, string>> = {
  crime: '犯罪',
  life: '生活',
  love: '恋愛',
  culture: '教養',
  combat: '戦闘',
};

/** 天分値の名前 */
export const SATASUPE_GIFT_NAMES: Readonly<Record<SatasupeGiftId, string>> = { body: '肉体', mind: '精神' };

/** 戦闘値と戦闘力の名前 */
export const SATASUPE_POWER_NAMES: Readonly<Record<SatasupePowerId, string>> = {
  initiative: '反応力',
  attack: '攻撃力',
  destroy: '破壊力',
  total: '戦闘力',
};

/** 環境値の並び */
export const SATASUPE_ENVIRONMENTS = namedList(
  ['crime', 'life', 'love', 'culture', 'combat'],
  SATASUPE_ENVIRONMENT_NAMES
);

/** 天分値の並び */
export const SATASUPE_GIFTS = namedList(['body', 'mind'], SATASUPE_GIFT_NAMES);

/** 戦闘値と戦闘力の並び */
export const SATASUPE_POWERS = namedList(['initiative', 'attack', 'destroy', 'total'], SATASUPE_POWER_NAMES);

/** 肉体点と精神点の基本の最大値 */
export const SATASUPE_POINT_MAX = 10;

/** 判定のファンブル値の既定 */
export const SATASUPE_DEFAULT_FUMBLE = 1;

/** 判定の必殺値の既定（必殺なし） */
export const SATASUPE_NO_CRITICAL = 13;

/** 重傷の境。肉体点か精神点がこの値以下なら、その重傷になる */
export const SATASUPE_SEVERE_WOUND_LIMIT = 5;

/** アジトに置ける物の数 */
export const SATASUPE_HIDEOUT_CAPACITY = 10;

/** 趣味の表。分野（1〜6）の行の、目（1〜6）の列の名前 */
const SATASUPE_HOBBIES: readonly (readonly string[])[] = [
  ['イベント', 'アブノーマル', 'カワイイ', 'トンデモ', 'マニア', 'ヲタク'],
  ['音楽', '好きなタグ', 'トレンド', '読書', 'パフォーマンス', '美術'],
  ['アラサガシ', 'おせっかい', '好きなタグ', '家事', 'ガリ勉', '健康'],
  ['アウトドア', '工作', 'スポーツ', '同一のタグ', 'ハイソ', '旅行'],
  ['育成', 'サビシガリヤ', 'ヒマツブシ', '宗教', '同一のタグ', 'ワビサビ'],
  ['アダルト', '飲食', 'ギャンブル', 'ゴシップ', 'ファッション', 'ハプニング'],
];

/**
 * 趣味の表から、分野と目の趣味の名前を引く。
 *
 * @param field 分野（1〜6 の整数）
 * @param roll 目（1〜6 の整数）
 * @returns 趣味の名前。分野か目が 1〜6 の整数でないときは null
 */
export function hobbyNameOf(field: number, roll: number): string | null {
  return SATASUPE_HOBBIES[field - 1]?.[roll - 1] ?? null;
}

/**
 * 識別子の並びと、識別子ごとの名前から、識別子と名前の組の並びを作る。
 *
 * @param ids 識別子の並び
 * @param names 識別子ごとの名前
 * @returns 識別子と名前の組の並び（識別子の並びの順）
 */
function namedList<Id extends string>(
  ids: readonly Id[],
  names: Readonly<Record<Id, string>>
): readonly SatasupeNamed<Id>[] {
  return ids.map((id) => ({ id, name: names[id] }));
}
