/** サタスペのコマの中身の作り方 */
import type { PieceContents } from '@axe/domain/character/import/sheet-import-piece-contents';
import type { SatasupeCharacter } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import { satasupeGameDataOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-game-data';
import { satasupePaletteHeadingsOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-palette';

/**
 * サタスペのキャラクターから、コマの中身を作る。
 * @param character サタスペのキャラクター
 * @returns コマの中身
 */
export function satasupePieceContentsOf(character: SatasupeCharacter): PieceContents {
  const gameData = satasupeGameDataOf(character);
  return { dicebot: 'Satasupe', gameData, paletteHeadings: satasupePaletteHeadingsOf(gameData) };
}
