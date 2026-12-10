/**
 * サタスペのコマの中身の組み立て。
 *
 * サタスペのキャラクターから、ダイスボットとゲームデータとパレットの見出しを作り、パレットの見出しを
 * サタスペのパレットの見出しの並びの設定の順に並べる。どのサイトから来たキャラクターかは知らない。
 */
import { orderedPaletteHeadingsOf } from '@axe/domain/character/import/sheet-import-palette-order';
import type { GamePieceContents } from '@axe/domain/character/import/sheet-import-piece-contents';
import type { SatasupeCharacter } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import { satasupePaletteHeadingsOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-palette';
import { SATASUPE_PALETTE_ORDER } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-piece-order';
import { satasupeGameDataOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-sheet-layout';

/** 取り込んだコマのダイスボット */
const SATASUPE_DICEBOT = 'Satasupe';

/**
 * サタスペのキャラクターからゲームのコマの中身を作る。パレットの見出しはゲームデータから作り、並びの設定の順に並べる。
 *
 * @param character サタスペのキャラクター
 * @returns ゲームのコマの中身
 */
export function satasupePieceContentsOf(character: SatasupeCharacter): GamePieceContents {
  const gameData = satasupeGameDataOf(character);
  return {
    dicebot: SATASUPE_DICEBOT,
    gameData,
    paletteHeadings: orderedPaletteHeadingsOf(satasupePaletteHeadingsOf(gameData), SATASUPE_PALETTE_ORDER),
  };
}
