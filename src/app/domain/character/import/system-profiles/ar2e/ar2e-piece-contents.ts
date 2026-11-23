/**
 * コマの中身の組み立て。
 *
 * アリアンロッド2E のキャラクターから、スキルの置き場と攻撃の組み合わせを決め、欄の案とパレットの案で、
 * 専用の取り込みのコマの中身（コマの名前・チャットの色・ダイスボット・欄・パレット）を決める。
 * どのサイトから来たキャラクターかは知らない。
 */
import { DedicatedPieceContents } from '@axe/domain/character/import/dedicated-piece-contents';
import { Ar2eCharacter } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { writeAr2ePalette } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-palette';
import { layoutAr2eSheet } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-sheet-layout';
import { planAttacks } from '@axe/domain/character/import/system-profiles/ar2e/attack-plan';
import { placeSkills } from '@axe/domain/character/import/system-profiles/ar2e/reference-names';

/** 取り込んだコマのダイスボット */
const AR2E_DICEBOT = 'Arianrhod';

/**
 * アリアンロッド2E のキャラクターから、スキルの置き場と攻撃の組み合わせを決め、コマの中身を決める。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns コマの中身
 */
export function ar2ePieceContentsOf(character: Ar2eCharacter): DedicatedPieceContents {
  const skills = placeSkills(character.skills);
  const attacks = planAttacks(character.hands, character.handedness);
  return {
    name: character.name,
    color: character.color,
    dicebot: AR2E_DICEBOT,
    sections: layoutAr2eSheet(character, skills),
    commands: writeAr2ePalette(skills, attacks),
  };
}
