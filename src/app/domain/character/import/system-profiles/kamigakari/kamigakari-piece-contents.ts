/**
 * 神我狩のコマの中身の組み立て。
 *
 * 神我狩のキャラクターから、武器・特性とタレント・所持品の行の見出しの名前と、攻撃の組み合わせを決め、欄の案と
 * パレットの案で、専用の取り込みのコマの中身（コマの名前・チャットの色・ダイスボット・欄・パレット）を決める。
 * 欄と、パレットの見出しのかたまりと、それぞれの中の見出しは、神我狩の並びの設定の順に並べる。
 * どのサイトから来たキャラクターかは知らない。
 */
import { headingEntriesOf, headingNameOf } from '@axe/domain/character/import/axe-notation';
import { DedicatedPieceContents } from '@axe/domain/character/import/dedicated-piece-contents';
import { orderedPieceContentsOf } from '@axe/domain/character/import/dedicated-piece-order';
import { planKamigakariAttacks } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-attack-plan';
import { KamigakariCharacter } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import { kamigakariPaletteBlocksOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-palette';
import { KAMIGAKARI_PIECE_ORDER } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-order';
import { layoutKamigakariSheet } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-sheet-layout';
import { UnorderedPieceContents } from '@axe/domain/character/import/unordered-piece-contents';

/** 取り込んだコマのダイスボット */
const KAMIGAKARI_DICEBOT = 'Kamigakari';

/**
 * 神我狩のキャラクターから、並べる前のコマの中身を作り、神我狩の並びの設定の順に並べて、コマの中身を決める。
 *
 * @param character 神我狩のキャラクター
 * @returns コマの中身
 */
export function kamigakariPieceContentsOf(character: KamigakariCharacter): DedicatedPieceContents {
  return orderedPieceContentsOf(kamigakariUnorderedPieceContentsOf(character), KAMIGAKARI_PIECE_ORDER);
}

/**
 * 神我狩のキャラクターから、武器と所持品の行に、見出しをたどる参照で 1 つずつ読める見出しの名前を付け、
 * 特性とタレントの行に、重なっても変えない見出しの名前を付け、攻撃の組み合わせを 1 回だけ決めて、並べる前のコマの中身を作る。
 *
 * @param character 神我狩のキャラクター
 * @returns 並べる前のコマの中身
 */
export function kamigakariUnorderedPieceContentsOf(character: KamigakariCharacter): UnorderedPieceContents {
  const weaponRows = headingEntriesOf(character.weapons);
  const talentRows = character.talents.map((value) => ({ value, headingName: headingNameOf(value.name) }));
  const itemRows = headingEntriesOf(character.items);
  return {
    name: character.name,
    color: character.color,
    dicebot: KAMIGAKARI_DICEBOT,
    sections: layoutKamigakariSheet(character, weaponRows, talentRows, itemRows),
    paletteBlocks: kamigakariPaletteBlocksOf(planKamigakariAttacks(weaponRows, character.dualAttack), talentRows),
  };
}
