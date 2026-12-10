/**
 * サタスペのまとめた武器。
 *
 * 名称と命中とダメージと射程と特殊機能が全部同じ武器の持ち物を 1 つにした武器を作り、特殊機能から必殺を読む。
 * 保管とアックスの名前は持たない。
 */
import type { SatasupeBelonging } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-belongings';
import type { SatasupeWeapon } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';

/** 特殊機能の中の必殺の書き方。最初の「必殺」と、そのすぐ後ろに続く半角の数字の並び（ないときは空） */
const CRITICAL_NOTE = /必殺([0-9]*)/;

/** まとめた武器。値は持ち物の値のまま */
export interface SatasupeMergedWeapon {
  /** 1 行の値にした名称 */
  readonly name: string;
  /** 命中 */
  readonly accuracy: string;
  readonly damage: string;
  readonly range: string;
  /** 特殊機能 */
  readonly notes: string;
  /** 必殺。特殊機能の最初の「必殺」のすぐ後ろに続く半角の数字の並び。すぐ後ろが数字でなければ空の文字 */
  readonly critical: string;
}

/**
 * 武器の持ち物をまとめる。名称と命中とダメージと射程と特殊機能を書かれたまま比べて、全部同じ持ち物を 1 つにし、
 * まとめた持ち物のうち最初のものの順に並べる。
 *
 * @param weapons 武器の持ち物（シートの順）
 * @returns まとめた武器の並び
 */
export function satasupeMergedWeaponsOf(weapons: readonly SatasupeBelonging<SatasupeWeapon>[]): SatasupeMergedWeapon[] {
  const merged = new Map<string, SatasupeMergedWeapon>();
  for (const weapon of weapons) {
    const { accuracy, damage, range, notes } = weapon.row;
    const key = JSON.stringify([weapon.name, accuracy, damage, range, notes]);
    if (!merged.has(key)) {
      merged.set(key, { name: weapon.name, accuracy, damage, range, notes, critical: criticalOf(notes) });
    }
  }
  return [...merged.values()];
}

/**
 * 特殊機能から必殺を読む。最初の「必殺」のすぐ後ろに続く半角の数字の並びを、書かれたまま返す。
 *
 * @param notes 特殊機能
 * @returns 必殺。「必殺」がないときと、最初の「必殺」のすぐ後ろが半角の数字でないときは空の文字
 */
function criticalOf(notes: string): string {
  return CRITICAL_NOTE.exec(notes)?.[1] ?? '';
}
