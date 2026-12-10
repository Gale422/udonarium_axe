/**
 * 神我狩のタイミングのまとまり。
 *
 * タイミングのまとまりの名前の並びと、特性とタレントのタイミングが入るまとまりの決め方を持つ。タイミングと同じ名前の
 * まとまりに入り、同じ名前のまとまりがなければ「その他」のまとまりに入る。アックスの書き方とサイトの項目名は持たない。
 */

/** どのまとまりの名前とも同じでないタイミングが入る、まとまりの名前 */
const OTHER_GROUP_NAME = 'その他';

/** タイミングのまとまりの名前の並び（まとまりを並べる順） */
export const KAMIGAKARI_TIMING_GROUP_NAMES: readonly string[] = [
  '開始',
  '準備',
  '攻撃',
  '防御',
  '終了',
  '特殊',
  '常時',
  OTHER_GROUP_NAME,
];

/**
 * タイミングが入るタイミングのまとまりの名前を返す。
 *
 * @param timing 特性とタレントのタイミング。書かれたまま比べる
 * @returns タイミングと同じ名前のまとまりの名前。なければ「その他」
 */
export function kamigakariTimingGroupNameOf(timing: string): string {
  return KAMIGAKARI_TIMING_GROUP_NAMES.includes(timing) ? timing : OTHER_GROUP_NAME;
}
