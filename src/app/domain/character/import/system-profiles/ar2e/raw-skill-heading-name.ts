/**
 * アリアンロッド2E のスキルのタイミングの名前。
 *
 * スキルのタイミングの値から、スキルのグループとスキルの中の見出しの名前の元になるタイミングの名前を決め、
 * 名前のあるスキルを、タイミングの名前の並びの順に、タイミングの名前ごとに分ける。
 * アックスの書き方とサイトの項目名は持たない。
 */
import { groupedByName } from '@axe/domain/character/import/grouped-by-name';
import type { Ar2eSkill } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';

/** タイミングの名前の並び（仕様書の順）。並びにないタイミングの名前は、この後ろに文字コードの小さい順に並べる */
export const AR2E_TIMINGS: readonly string[] = [
  '戦闘前',
  'セットアップ',
  'イニシアチブ',
  'フリー',
  'ムーブ',
  'レガシー',
  'マイナー',
  'メジャー',
  '判定の直前',
  '判定の直後',
  'DRの直前',
  'DRの直後',
  'リアクション',
  'クリンナップ',
  '戦闘不能',
  '効果参照',
  'パッシブ',
  'アイテム',
];

/** スキルを取得するタイミング。スキルを使えるタイミングでないので、タイミングの値から除く */
const ACQUISITION_TIMING = 'メイキング';

/** タイミングの値の部分の区切り */
const TIMING_SEPARATOR = '/';

/** 除いた残りが空のときのタイミングの名前 */
const TIMING_WHEN_EMPTY = '効果参照';

/** タイミングの名前と、そのタイミングの名前のスキル */
export interface Ar2eTimingSkills {
  readonly timingName: string;
  /** スキル（渡した順） */
  readonly skills: readonly Ar2eSkill[];
}

/**
 * スキルのタイミングの値から、タイミングの名前を決める。値を「/」で区切った部分のうち「メイキング」と同じ部分を除いて
 * 残りの部分を「/」でつなぎ、つないだ結果が空の文字なら効果参照にする。残りの部分は書き換えない。
 *
 * @param timing スキルのタイミングの値
 * @returns タイミングの名前
 */
export function ar2eSkillTimingNameOf(timing: string): string {
  const name = timing
    .split(TIMING_SEPARATOR)
    .filter((part) => part !== ACQUISITION_TIMING)
    .join(TIMING_SEPARATOR);
  return name === '' ? TIMING_WHEN_EMPTY : name;
}

/**
 * スキルをタイミングの名前ごとに分ける。タイミングの名前は、並びにある名前を並びの順に置き、並びにない名前をその後ろに
 * 文字コードの小さい順に置く。同じタイミングの名前のスキルは渡した順に並べる。
 *
 * @param skills スキル
 * @returns タイミングの名前ごとのスキル（タイミングの名前の並びの順）。スキルがなければ空の並び
 */
export function ar2eSkillsByTimingNameOf(skills: readonly Ar2eSkill[]): Ar2eTimingSkills[] {
  return groupedByName(skills, (skill) => ar2eSkillTimingNameOf(skill.timing))
    .sort((a, b) => compareTimingNames(a.name, b.name))
    .map((group) => ({ timingName: group.name, skills: group.items }));
}

/**
 * 2 つのタイミングの名前を並びの順で比べる。並びの中の位置で比べ、同じ位置（どちらも並びにない）なら文字コードで比べる。
 *
 * @param a タイミングの名前
 * @param b タイミングの名前
 * @returns a が先なら負の数、b が先なら正の数、同じなら 0
 */
function compareTimingNames(a: string, b: string): number {
  const byRank = timingRankOf(a) - timingRankOf(b);
  if (byRank !== 0) return byRank;
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/**
 * タイミングの名前の並びの中の位置を引く。
 *
 * @param name タイミングの名前
 * @returns 並びの中の位置。並びにない名前は並びの長さ
 */
function timingRankOf(name: string): number {
  const index = AR2E_TIMINGS.indexOf(name);
  return index >= 0 ? index : AR2E_TIMINGS.length;
}
