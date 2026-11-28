/**
 * サタスペのコマの中身の組み立て。
 *
 * サタスペのキャラクターから物の置き場と武器の表の行を決め、欄の案とパレットの案で、専用の取り込みのコマの中身
 * （コマの名前・チャットの色・ダイスボット・欄・パレット）を決める。
 * 欄と、パレットの見出しのかたまりと、それぞれの中の見出しは、サタスペの並びの設定の順に並べる。
 * どのサイトから来たキャラクターかは知らない。
 */
import { DedicatedPieceContents } from '@axe/domain/character/import/dedicated-piece-contents';
import { orderedPieceContentsOf } from '@axe/domain/character/import/dedicated-piece-order';
import { planBelongings } from '@axe/domain/character/import/system-profiles/satasupe/belonging-places';
import { SatasupeCharacter } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import { satasupePaletteBlocksOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-palette';
import { SATASUPE_PIECE_ORDER } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-piece-order';
import { weaponRowsOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-reference-names';
import { layoutSatasupeSheet } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-sheet-layout';
import { UnorderedPieceContents } from '@axe/domain/character/import/unordered-piece-contents';

/** 取り込んだコマのダイスボット */
const SATASUPE_DICEBOT = 'Satasupe';

/**
 * サタスペのキャラクターから、並べる前のコマの中身を作り、サタスペの並びの設定の順に並べて、コマの中身を決める。
 *
 * @param character サタスペのキャラクター
 * @returns コマの中身
 */
export function satasupePieceContentsOf(character: SatasupeCharacter): DedicatedPieceContents {
  return orderedPieceContentsOf(satasupeUnorderedPieceContentsOf(character), SATASUPE_PIECE_ORDER);
}

/**
 * サタスペのキャラクターから物の置き場と武器の表の行を 1 回だけ決め、並べる前のコマの中身を作る。
 *
 * @param character サタスペのキャラクター
 * @returns 並べる前のコマの中身
 */
export function satasupeUnorderedPieceContentsOf(character: SatasupeCharacter): UnorderedPieceContents {
  const plan = planBelongings(character);
  const weaponRows = weaponRowsOf(character.weapons);
  return {
    name: character.name,
    color: character.color,
    dicebot: SATASUPE_DICEBOT,
    sections: layoutSatasupeSheet(character, plan, weaponRows),
    paletteBlocks: satasupePaletteBlocksOf(weaponRows),
  };
}
