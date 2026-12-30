/** 神我狩のコマの中身の作り方 */
import type { PieceContents } from '@axe/domain/character/import/sheet-import-piece-contents';
import type { KamigakariCharacter } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import { kamigakariGameDataOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-game-data';
import { kamigakariPaletteHeadingsOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-palette';

/**
 * 神我狩のキャラクターから、表の名前のある行だけを使って、コマの中身を作る。
 * @param character 神我狩のキャラクター
 * @returns コマの中身
 */
export function kamigakariPieceContentsOf(character: KamigakariCharacter): PieceContents {
  const isNamed = ({ name }: { readonly name: string }) => name !== '';
  const talents = character.talents.filter(isNamed);
  const gameData = kamigakariGameDataOf({
    ...character,
    weapons: character.weapons.filter(isNamed),
    talents,
    items: character.items.filter(isNamed),
    connections: character.connections.filter(isNamed),
  });
  return { dicebot: 'Kamigakari', gameData, paletteHeadings: kamigakariPaletteHeadingsOf(talents, gameData) };
}
