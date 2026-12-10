/**
 * アリアンロッド2E のスキルの説明。
 *
 * スキルの 1 行から、名称と取得元と分類、SL とタイミングと判定、対象と射程、コストと使用条件、効果の 5 行を、
 * 空でない値だけを名前と区切りと一緒に並べた文にする。コストが 0 か空なら「―」と書く。
 * アックスの名前とサイトの項目名は持たない。
 */
import { filledTextOf } from '@axe/domain/character/import/sheet-import-filled-text';
import type { Ar2eSkill } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';

/** 「―」と書くコストの値（ゆとシートの閲覧画面と同じ） */
const COST_SHOWN_AS_NONE: ReadonlySet<string> = new Set(['', '0']);

/** コストが 0 か空のときに書く値 */
const NO_COST = '―';

/**
 * スキルの説明を作る。`≪名称≫[取得元:…][分類:…]`、`[SL:…][タイミング:…][判定:…]`、`[対象:…][射程:…]`、
 * `[コスト:…][使用条件:…]`、`[効果]:…` の 5 行を改行でつなぎ、空の文字の値は名前と区切りごと省き、残る値のない行は作らない。
 * コストが「0」か空の文字なら「―」と書き、タイミングは書かれたまま書く。
 *
 * @param skill スキルの表の 1 行
 * @returns スキルの説明
 */
export function ar2eSkillDescriptionOf(skill: Ar2eSkill): string {
  return filledTextOf([
    {
      values: [
        { value: skill.name, label: '≪', suffix: '≫' },
        { value: skill.source, label: '[取得元:', suffix: ']' },
        { value: skill.category, label: '[分類:', suffix: ']' },
      ],
    },
    {
      values: [
        { value: skill.level, label: '[SL:', suffix: ']' },
        { value: skill.timing, label: '[タイミング:', suffix: ']' },
        { value: skill.check, label: '[判定:', suffix: ']' },
      ],
    },
    {
      values: [
        { value: skill.target, label: '[対象:', suffix: ']' },
        { value: skill.range, label: '[射程:', suffix: ']' },
      ],
    },
    {
      values: [
        { value: COST_SHOWN_AS_NONE.has(skill.cost) ? NO_COST : skill.cost, label: '[コスト:', suffix: ']' },
        { value: skill.requirement, label: '[使用条件:', suffix: ']' },
      ],
    },
    { values: [{ value: skill.effect, label: '[効果]:' }] },
  ]);
}
