/**
 * アリアンロッド2E のコマの中身の組み立て。
 *
 * アリアンロッド2E のキャラクターから名前のあるスキルを選び、ダイスボットとゲームデータとパレットの見出しを作り、
 * パレットの見出しをアリアンロッド2E のパレットの見出しの並びの設定の順に並べる。どのサイトから来たキャラクターかは知らない。
 */
import { orderedPaletteHeadingsOf } from '@axe/domain/character/import/sheet-import-palette-order';
import type { GamePieceContents } from '@axe/domain/character/import/sheet-import-piece-contents';
import type { Ar2eCharacter, Ar2eSkill } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { ar2ePaletteHeadingsOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-palette';
import { AR2E_PALETTE_ORDER } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-piece-order';
import { ar2eGameDataOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-sheet-layout';

/** 取り込んだコマのダイスボット */
const AR2E_DICEBOT = 'Arianrhod';

/**
 * アリアンロッド2E のキャラクターのスキルの表から、名前が空の文字でないスキルをシートの順に選ぶ。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns 名前のあるスキル（シートの順）
 */
export function ar2eNamedSkillsOf(character: Ar2eCharacter): Ar2eSkill[] {
  return character.skills.filter((skill) => skill.name !== '');
}

/**
 * アリアンロッド2E のキャラクターからゲームのコマの中身を作る。名前のあるスキルを選んでゲームデータとパレットの見出しを作り、
 * パレットの見出しを並びの設定の順に並べる。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns ゲームのコマの中身
 */
export function ar2ePieceContentsOf(character: Ar2eCharacter): GamePieceContents {
  const skills = ar2eNamedSkillsOf(character);
  return {
    dicebot: AR2E_DICEBOT,
    gameData: ar2eGameDataOf(character, skills),
    paletteHeadings: orderedPaletteHeadingsOf(ar2ePaletteHeadingsOf(character, skills), AR2E_PALETTE_ORDER),
  };
}
