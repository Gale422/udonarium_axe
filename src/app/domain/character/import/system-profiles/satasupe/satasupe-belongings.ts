/**
 * サタスペの持ち物。
 *
 * 武器と一般装備と乗物の表の行のうち、名称が空の値でない行を、名称を 1 行の値にして持ち物にする。
 * 置き場所と枠とアックスの名前は持たない。
 */
import type {
  SatasupeCharacter,
  SatasupeOutfit,
  SatasupeVehicle,
  SatasupeWeapon,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import { satasupeSingleLineOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-single-line';

/** 持ち物。1 行の値にした名称と、元の表の行 */
export interface SatasupeBelonging<Row> {
  /** 1 行の値にした名称 */
  readonly name: string;
  /** 表の行 */
  readonly row: Row;
}

/** 種類ごとの持ち物。どれもシートの順 */
export interface SatasupeBelongings {
  readonly weapons: readonly SatasupeBelonging<SatasupeWeapon>[];
  readonly outfits: readonly SatasupeBelonging<SatasupeOutfit>[];
  readonly vehicles: readonly SatasupeBelonging<SatasupeVehicle>[];
}

/**
 * キャラクターの武器と一般装備と乗物の表の行から持ち物を作る。名称が空の文字でない行だけを、シートの順に持ち物にし、
 * 名称を 1 行の値にして持つ。
 *
 * @param character サタスペのキャラクター
 * @returns 種類ごとの持ち物
 */
export function satasupeBelongingsOf(character: SatasupeCharacter): SatasupeBelongings {
  return {
    weapons: belongingsOf(character.weapons),
    outfits: belongingsOf(character.outfits),
    vehicles: belongingsOf(character.vehicles),
  };
}

/**
 * 表の行から持ち物を作る。名称が空の文字でない行だけを、表の順に持ち物にし、名称を 1 行の値にして持つ。
 *
 * @param rows 名称を持つ表の行
 * @returns 持ち物（表の順）
 */
function belongingsOf<Row extends { readonly name: string }>(rows: readonly Row[]): SatasupeBelonging<Row>[] {
  return rows.filter((row) => row.name !== '').map((row) => ({ name: satasupeSingleLineOf(row.name), row }));
}
