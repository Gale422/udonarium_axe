/**
 * サタスペのコマの中身の組み立て。
 *
 * サタスペのキャラクターから物の置き場と武器の表の行を決め、欄の案とパレットの案で、専用の取り込みのコマの中身
 * （コマの名前・ダイスボット・欄・パレット）を決める。どのサイトから来たキャラクターかは知らない。
 */
import { DedicatedPieceContents } from '@axe/domain/character/import/dedicated-piece-contents';
import { planBelongings } from '@axe/domain/character/import/system-profiles/satasupe/belonging-places';
import { SatasupeCharacter } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import { writeSatasupePalette } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-palette';
import { weaponRowsOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-reference-names';
import { layoutSatasupeSheet } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-sheet-layout';

/** 取り込んだコマのダイスボット */
const SATASUPE_DICEBOT = 'Satasupe';

/**
 * サタスペのキャラクターから物の置き場と武器の表の行を 1 回だけ決め、コマの中身を決める。発言の色は付けない。
 *
 * @param character サタスペのキャラクター
 * @returns コマの中身
 */
export function satasupePieceContentsOf(character: SatasupeCharacter): DedicatedPieceContents {
  const plan = planBelongings(character);
  const weaponRows = weaponRowsOf(character.weapons);
  return {
    name: character.name,
    color: '',
    dicebot: SATASUPE_DICEBOT,
    sections: layoutSatasupeSheet(character, plan, weaponRows),
    commands: writeSatasupePalette(weaponRows),
  };
}
