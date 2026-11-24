/**
 * コマの中身の組み立て。
 *
 * アリアンロッド2E のキャラクターから、スキルの置き場と攻撃の組み合わせを決め、欄の案とパレットの案で、
 * 専用の取り込みのコマの中身（コマの名前・チャットの色・ダイスボット・欄・パレット）を決める。
 * 欄と、パレットの見出しのかたまりと、それぞれの中の見出しは、アリアンロッド2E の並びの設定の順に並べる。
 * どのサイトから来たキャラクターかは知らない。
 */
import { DedicatedPieceContents } from '@axe/domain/character/import/dedicated-piece-contents';
import { orderedPieceContentsOf } from '@axe/domain/character/import/dedicated-piece-order';
import { Ar2eCharacter } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { ar2ePaletteBlocksOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-palette';
import { AR2E_PIECE_ORDER } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-piece-order';
import { layoutAr2eSheet } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-sheet-layout';
import { planAttacks } from '@axe/domain/character/import/system-profiles/ar2e/attack-plan';
import { placeSkills } from '@axe/domain/character/import/system-profiles/ar2e/reference-names';
import { UnorderedPieceContents } from '@axe/domain/character/import/unordered-piece-contents';

/** 取り込んだコマのダイスボット */
const AR2E_DICEBOT = 'Arianrhod';

/**
 * アリアンロッド2E のキャラクターから、並べる前のコマの中身を作り、アリアンロッド2E の並びの設定の順に並べて、コマの中身を決める。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns コマの中身
 */
export function ar2ePieceContentsOf(character: Ar2eCharacter): DedicatedPieceContents {
  return orderedPieceContentsOf(ar2eUnorderedPieceContentsOf(character), AR2E_PIECE_ORDER);
}

/**
 * アリアンロッド2E のキャラクターから、スキルの置き場と攻撃の組み合わせを 1 回だけ決め、並べる前のコマの中身を作る。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns 並べる前のコマの中身
 */
export function ar2eUnorderedPieceContentsOf(character: Ar2eCharacter): UnorderedPieceContents {
  const skills = placeSkills(character.skills);
  const attacks = planAttacks(character.hands, character.handedness);
  return {
    name: character.name,
    color: character.color,
    dicebot: AR2E_DICEBOT,
    sections: layoutAr2eSheet(character, skills),
    paletteBlocks: ar2ePaletteBlocksOf(skills, attacks),
  };
}
