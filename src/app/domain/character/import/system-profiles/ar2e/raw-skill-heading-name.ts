/**
 * スキルのタイミングの見出しの直す前の名前の決め方。
 *
 * スキルの書かれたタイミングから、スキルを入れるタイミングの見出しの、直す前の名前（参照で読める名前に直す前のもの）を決める。
 * ルールが決める、使える決まったタイミングと取得のタイミングを使う。参照で読める名前への直し方と、見出しの並びは持たない。
 */
import {
  AR2E_ACQUISITION_TIMING,
  AR2E_TIMINGS,
  Ar2eTiming,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-catalog';

/** タイミングが空のスキルを入れる見出しの名前 */
const HEADING_WHEN_EMPTY: Ar2eTiming = '効果参照';

/** 取得のタイミングのほかに、使えるタイミングが書かれていないスキルを入れる見出しの名前 */
const UNKNOWN_HEADING = '不明';

/** 「〇〇／メイキング」のような、タイミングを並べた書き方の区切り */
const TIMING_SEPARATOR = /[／/]/;

/**
 * スキルの書かれたタイミングから、スキルを入れるタイミングの見出しの、直す前の名前を決める。
 *
 * 空なら、効果参照にする。
 * そうでなければ、「／」か「/」で区切った部分から、空の部分と、取得のタイミング（メイキング）と書かれたまま同じ部分を除く。
 * 残りがなければ不明にし、残りの最初の部分が、空白も含めて書かれたまま決まったタイミングと同じなら、その決まったタイミングにする。
 * どちらでもなければ、除いた部分がないなら書かれたままにし、あるなら、残りの部分を、最初の区切りの文字でつなぐ。
 *
 * @param timing 書かれたタイミング
 * @returns 見出しの直す前の名前。決まったタイミング、不明、または、書かれたタイミング（メイキングと空の部分を除いたもの）
 */
export function rawSkillHeadingNameOf(timing: string): string {
  if (timing === '') return HEADING_WHEN_EMPTY;
  const parts = timing.split(TIMING_SEPARATOR);
  const usable = parts.filter((part) => part !== '' && part !== AR2E_ACQUISITION_TIMING);
  if (usable.length === 0) return UNKNOWN_HEADING;
  const listed = AR2E_TIMINGS.find((fixed) => fixed === usable[0]);
  if (listed !== undefined) return listed;
  if (usable.length === parts.length) return timing;
  return usable.join(timing.match(TIMING_SEPARATOR)?.[0] ?? '');
}
