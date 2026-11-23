/**
 * 神我狩のコマの中身の組み立て。
 *
 * 神我狩のキャラクターから、武器・特性とタレント・所持品の行の見出しの名前と、攻撃の組み合わせを決め、欄の案と
 * パレットの案で、専用の取り込みのコマの中身（コマの名前・ダイスボット・欄・パレット）を決める。
 * どのサイトから来たキャラクターかは知らない。
 */
import { headingEntriesOf } from '@axe/domain/character/import/axe-notation';
import { DedicatedPieceContents } from '@axe/domain/character/import/dedicated-piece-contents';
import { planKamigakariAttacks } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-attack-plan';
import { KamigakariCharacter } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import { writeKamigakariPalette } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-palette';
import { layoutKamigakariSheet } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-sheet-layout';

/** 取り込んだコマのダイスボット */
const KAMIGAKARI_DICEBOT = 'Kamigakari';

/**
 * 神我狩のキャラクターから、武器・特性とタレント・所持品の行に、見出しをたどる参照で 1 つずつ読める見出しの名前を付け、
 * 攻撃の組み合わせを 1 回だけ決めて、コマの中身を決める。発言の色は付けない。
 *
 * @param character 神我狩のキャラクター
 * @returns コマの中身
 */
export function kamigakariPieceContentsOf(character: KamigakariCharacter): DedicatedPieceContents {
  const weaponRows = headingEntriesOf(character.weapons);
  const talentRows = headingEntriesOf(character.talents);
  const itemRows = headingEntriesOf(character.items);
  return {
    name: character.name,
    color: '',
    dicebot: KAMIGAKARI_DICEBOT,
    sections: layoutKamigakariSheet(character, weaponRows, talentRows, itemRows),
    commands: writeKamigakariPalette(planKamigakariAttacks(weaponRows, character.dualAttack), talentRows),
  };
}
