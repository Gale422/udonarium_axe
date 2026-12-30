/** アリアンロッド2E のコマの中身の作り方 */
import type { PieceContents } from '@axe/domain/character/import/sheet-import-piece-contents';
import type { Ar2eCharacter } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { ar2eGameDataOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-game-data';
import { ar2ePaletteHeadingsOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-palette';
import { ar2eSkillsByTimingOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-skill-timing';

/**
 * アリアンロッド2E のキャラクターから、コマの中身を作る。
 * @param character アリアンロッド2E のキャラクター
 * @returns コマの中身
 */
export function ar2ePieceContentsOf(character: Ar2eCharacter): PieceContents {
  const skillsByTiming = ar2eSkillsByTimingOf(character.skills);
  return {
    dicebot: 'Arianrhod',
    gameData: ar2eGameDataOf(character, skillsByTiming),
    paletteHeadings: ar2ePaletteHeadingsOf(character, skillsByTiming),
  };
}
