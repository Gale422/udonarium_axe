/**
 * 神我狩のコマの中身の組み立て。
 *
 * 神我狩のキャラクターから表の名前のある行を選び、ダイスボットとゲームデータとパレットの見出しを作り、
 * パレットの見出しを神我狩のパレットの見出しの並びの設定の順に並べる。どのサイトから来たキャラクターかは知らない。
 */
import { orderedPaletteHeadingsOf } from '@axe/domain/character/import/sheet-import-palette-order';
import type { GamePieceContents } from '@axe/domain/character/import/sheet-import-piece-contents';
import type {
  KamigakariCharacter,
  KamigakariConnection,
  KamigakariItem,
  KamigakariTalent,
  KamigakariWeapon,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import { kamigakariPaletteHeadingsOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-palette';
import { KAMIGAKARI_PALETTE_ORDER } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-order';
import { kamigakariGameDataOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-sheet-layout';

/** 取り込んだコマのダイスボット */
const KAMIGAKARI_DICEBOT = 'Kamigakari';

/** 神我狩のキャラクターの 4 つの表の名前のある行。どれも表の順 */
export interface KamigakariNamedRows {
  readonly weapons: readonly KamigakariWeapon[];
  readonly talents: readonly KamigakariTalent[];
  readonly items: readonly KamigakariItem[];
  readonly connections: readonly KamigakariConnection[];
}

/**
 * 神我狩のキャラクターの武器と盾と特性とタレントと所持品とコネクションの表から、名前が空の文字でない行を表の順に選ぶ。
 *
 * @param character 神我狩のキャラクター
 * @returns 表の名前のある行
 */
export function kamigakariNamedRowsOf(character: KamigakariCharacter): KamigakariNamedRows {
  return {
    weapons: character.weapons.filter(isNamed),
    talents: character.talents.filter(isNamed),
    items: character.items.filter(isNamed),
    connections: character.connections.filter(isNamed),
  };
}

/**
 * 神我狩のキャラクターからゲームのコマの中身を作る。表の名前のある行を選んでゲームデータとパレットの見出しを作り、
 * パレットの見出しを並びの設定の順に並べる。
 *
 * @param character 神我狩のキャラクター
 * @returns ゲームのコマの中身
 */
export function kamigakariPieceContentsOf(character: KamigakariCharacter): GamePieceContents {
  const rows = kamigakariNamedRowsOf(character);
  const gameData = kamigakariGameDataOf(character, rows);
  const paletteHeadings = kamigakariPaletteHeadingsOf(rows.talents, gameData);
  return {
    dicebot: KAMIGAKARI_DICEBOT,
    gameData,
    paletteHeadings: orderedPaletteHeadingsOf(paletteHeadings, KAMIGAKARI_PALETTE_ORDER),
  };
}

/**
 * 表の行に名前があるかを見る。
 *
 * @param row 名前を持つ表の行
 * @returns 名前が空の文字でなければ true
 */
function isNamed(row: { readonly name: string }): boolean {
  return row.name !== '';
}
