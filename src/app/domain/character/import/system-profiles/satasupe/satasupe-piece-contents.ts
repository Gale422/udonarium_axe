/**
 * サタスペのコマの中身の組み立て。
 *
 * サタスペのキャラクターから物の置き場と武器の表の行を決め、欄の案とパレットの案で、取り込みの中間の形に、
 * コマの名前・ダイスボット・欄・パレットを入れる。どのサイトから来たキャラクターかは知らない。
 */
import { ImportedCharacter } from '@axe/domain/character/import/imported-character';
import { planBelongings } from '@axe/domain/character/import/system-profiles/satasupe/belonging-places';
import { SatasupeCharacter } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import { writeSatasupePalette } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-palette';
import { weaponRowsOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-reference-names';
import { layoutSatasupeSheet } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-sheet-layout';

/** 取り込んだコマのダイスボット */
const SATASUPE_DICEBOT = 'Satasupe';

/**
 * サタスペのキャラクターから物の置き場と武器の表の行を決め、取り込みの中間の形に、コマの名前、ダイスボット、欄、
 * パレットを入れる。
 *
 * @param imported 中身を入れる、取り込みの中間の形
 * @param character サタスペのキャラクター
 * @returns 中身を入れた、取り込みの中間の形（渡したもの）
 */
export function fillSatasupePieceContents(
  imported: ImportedCharacter,
  character: SatasupeCharacter
): ImportedCharacter {
  const plan = planBelongings(character);
  const weaponRows = weaponRowsOf(character.weapons);
  // 中間の形のリソース・パラメータ・メモ・参照元には置かない。アックスの組み立てが、それらから同じ名前の欄を別に作り、重なるため
  imported.name = character.name;
  imported.dicebot = SATASUPE_DICEBOT;
  imported.sections = layoutSatasupeSheet(character, plan, weaponRows);
  imported.commands = writeSatasupePalette(weaponRows);
  return imported;
}
