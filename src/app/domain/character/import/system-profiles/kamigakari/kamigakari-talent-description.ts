/**
 * 神我狩の特性とタレントの説明。
 *
 * 特性とタレントの 1 行から、名称と取得元、タイミングと距離と対象、コストと制限、効果の 4 行を、
 * 空でない値だけを名前と区切りと一緒に並べた文にする。名称は行の名前。アックスの名前とサイトの項目名は持たない。
 */
import { filledTextOf } from '@axe/domain/character/import/sheet-import-filled-text';
import type { KamigakariTalent } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';

/**
 * 特性とタレントの説明を作る。`≪名称≫[取得元:…]`、`[タイミング:…][距離:…][対象:…]`、`[コスト:…][制限:…]`、
 * `[効果]:…` の 4 行を改行でつなぎ、空の文字の値は名前と区切りごと省き、残る値のない行は作らない。
 *
 * @param talent 特性とタレントの表の 1 行
 * @returns 特性とタレントの説明。残る値がなければ空の文字
 */
export function kamigakariTalentDescriptionOf(talent: KamigakariTalent): string {
  return filledTextOf([
    {
      values: [
        { value: talent.name, label: '≪', suffix: '≫' },
        { value: talent.source, label: '[取得元:', suffix: ']' },
      ],
    },
    {
      values: [
        { value: talent.timing, label: '[タイミング:', suffix: ']' },
        { value: talent.range, label: '[距離:', suffix: ']' },
        { value: talent.target, label: '[対象:', suffix: ']' },
      ],
    },
    {
      values: [
        { value: talent.cost, label: '[コスト:', suffix: ']' },
        { value: talent.limit, label: '[制限:', suffix: ']' },
      ],
    },
    { values: [{ value: talent.effect, label: '[効果]:' }] },
  ]);
}
