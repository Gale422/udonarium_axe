/**
 * キャラクター保管所の専用の取り込みの見分け。
 *
 * キャラクター保管所のシートを、システムの印（`game`）で、専用の取り込みのあるゲームに見分け、そのゲームの読み手で
 * まとめたキャラクターから、そのゲームの組み立てでコマの中身を作り、取り込みの中間の形にする。
 */
import { CharasheetRecord } from '@axe/domain/character/import/charasheet-record';
import { DedicatedPieceContents, importedCharacterOf } from '@axe/domain/character/import/dedicated-piece-contents';
import { ImportedCharacter } from '@axe/domain/character/import/imported-character';
import { ar2ePieceContentsOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-piece-contents';
import { readCharasheetAr2eCharacter } from '@axe/domain/character/import/system-profiles/charasheet-ar2e/charasheet-ar2e-reader';
import { readCharasheetKamigakariCharacter } from '@axe/domain/character/import/system-profiles/charasheet-kamigakari/charasheet-kamigakari-reader';
import { isCharasheetGame } from '@axe/domain/character/import/system-profiles/charasheet-shared';
import { kamigakariPieceContentsOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-contents';

/** 専用の取り込みのあるゲームの、システムの印と、記録からコマの中身を作る処理 */
interface CharasheetDedicatedGame {
  /** システムの印（`game`） */
  readonly game: string;
  /** 記録を、そのゲームの読み手でキャラクターにまとめ、そのゲームの組み立てでコマの中身にする */
  readonly contentsOf: (record: CharasheetRecord) => DedicatedPieceContents;
}

/** 専用の取り込みのあるゲーム */
export const CHARASHEET_DEDICATED_GAMES: readonly CharasheetDedicatedGame[] = [
  { game: 'ara2', contentsOf: (record) => ar2ePieceContentsOf(readCharasheetAr2eCharacter(record)) },
  { game: 'kmgkr', contentsOf: (record) => kamigakariPieceContentsOf(readCharasheetKamigakariCharacter(record)) },
];

/**
 * 貼られたデータが、専用の取り込みのあるゲームのキャラクター保管所のシートなら、取り込みの中間の形にする。
 *
 * @param parsed 貼られたデータ（JSON を読んだもの）
 * @returns 取り込みの中間の形。専用の取り込みのあるゲームのシートでなければ null
 */
export function buildCharasheetDedicatedCharacter(parsed: unknown): ImportedCharacter | null {
  const dedicated = CHARASHEET_DEDICATED_GAMES.find(({ game }) => isCharasheetGame(parsed, game));
  if (!dedicated) return null;
  const record = new CharasheetRecord(parsed as Record<string, unknown>);
  return importedCharacterOf('charasheet', dedicated.contentsOf(record));
}
