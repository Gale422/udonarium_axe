/**
 * ゆとシートの見分け。
 *
 * 貼られたデータが、ゆとシートのアリアンロッド2E の PC かを見分け、ゆとシートの読み手でまとめたキャラクターから、
 * コマの中身の組み立てでコマの中身を作り、取り込みの中間の形にする。
 */
import { importedCharacterOf } from '@axe/domain/character/import/dedicated-piece-contents';
import { asString, ImportedCharacter, isNonEmptyScalar } from '@axe/domain/character/import/imported-character';
import { ar2ePieceContentsOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-piece-contents';
import { readYtsheetAr2eCharacter } from '@axe/domain/character/import/system-profiles/ytsheet-ar2e/ytsheet-ar2e-reader';
import { YtsheetRecord } from '@axe/domain/character/import/ytsheet-record';

/** アリアンロッド2E のシートのアドレスに入る部分 */
const AR2E_SHEET_PATH = '/ar2e/';

/**
 * 貼られたデータが、ゆとシートのアリアンロッド2E の PC のシートかを見分ける。
 *
 * シートのアドレスが `/ar2e/` を含み、エネミーとギルドの印（`type`）がないものを、PC のシートとする。
 *
 * @param parsed JSON を読んだもの
 * @returns ゆとシートのアリアンロッド2E の PC のシートなら true
 */
export function isYtsheetAr2eCharacter(parsed: unknown): boolean {
  if (parsed == null || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
  const record = parsed as Record<string, unknown>;
  return asString(record['sheetURL']).includes(AR2E_SHEET_PATH) && !isNonEmptyScalar(record['type']);
}

/**
 * ゆとシートのアリアンロッド2E の PC のシートを、ゆとシートの読み手でアリアンロッド2E のキャラクターにまとめ、
 * コマの中身の組み立てで、取り込みの中間の形にする。
 *
 * @param parsed JSON を読んだもの
 * @returns 取り込みの中間の形。アリアンロッド2E の PC のシートでなければ null
 */
export function buildYtsheetAr2eCharacter(parsed: unknown): ImportedCharacter | null {
  if (!isYtsheetAr2eCharacter(parsed)) return null;
  const character = readYtsheetAr2eCharacter(new YtsheetRecord(parsed as Record<string, unknown>));
  return importedCharacterOf('ytsheet', ar2ePieceContentsOf(character));
}
