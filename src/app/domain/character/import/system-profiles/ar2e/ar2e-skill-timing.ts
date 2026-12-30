/** アリアンロッド2E のスキルの、タイミングの見出しでの分け方 */
import { groupedByName, type NamedGroup } from '@axe/domain/character/import/grouped-by-name';
import type { Ar2eSkill } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';

/** タイミングの見出しの名前の並び */
const TIMINGS = [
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

/**
 * 名前のあるスキルを、タイミングの見出しの名前ごとに分ける。
 * @param skills スキル
 * @returns タイミングの見出しの名前ごとのスキル
 */
export function ar2eSkillsByTimingOf(skills: readonly Ar2eSkill[]): NamedGroup<Ar2eSkill>[] {
  return groupedByName(
    skills.filter((skill) => skill.name !== ''),
    (skill) => timingNameOf(skill.timing),
    TIMINGS
  );
}

/**
 * スキルのタイミングの値から、スキルを取得する時の「メイキング」を除いて、タイミングの見出しの名前にする。
 * @param timing スキルのタイミングの値
 * @returns タイミングの見出しの名前
 */
function timingNameOf(timing: string): string {
  const usedTimings = timing.split('/').filter((part) => part !== 'メイキング');
  return usedTimings.join('/') || '効果参照';
}
