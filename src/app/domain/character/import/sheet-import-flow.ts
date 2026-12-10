/**
 * シートの取り込みの流れ。
 *
 * 読む段と組み立てる段と出す段をつなぐ。ゲームの読み手には取り込む値を読む記録を渡し、
 * 名前と発言の色はシートの値のまま出す段に渡す。どのゲームもどのサイトも知らない。
 */
import { toHalfWidth } from '@axe/core/util/string-util';
import type { ImportedCharacter, ImportSourceFormat } from '@axe/domain/character/import/imported-character';
import type { GamePieceContents } from '@axe/domain/character/import/sheet-import-piece-contents';
import { importedCharacterOfPiece } from '@axe/domain/character/import/sheet-import-piece-output';
import type { SheetImportSiteRecord } from '@axe/domain/character/import/sheet-import-site-record';

/**
 * サイトの記録をゲームの読み手とゲームのコマの中身の組み立てと出し方に順に通して取り込みの中間の形にする。
 * 読み手には取り込む値を読む記録を渡し、名前と発言の色は渡された記録のシートの値のまま出し方に渡す。
 *
 * @param sourceFormat どのサイトから来たか
 * @param record サイトの記録
 * @param read ゲームの読み手
 * @param build ゲームのコマの中身の組み立て
 * @returns 取り込みの中間の形
 */
export function importedCharacterThroughFlow<SiteRecord extends SheetImportSiteRecord<SiteRecord>, Character>(
  sourceFormat: ImportSourceFormat,
  record: SiteRecord,
  read: (record: SiteRecord) => Character,
  build: (character: Character) => GamePieceContents
): ImportedCharacter {
  const built = build(read(record.convertedBy(importedValueOf)));
  return importedCharacterOfPiece(sourceFormat, { ...built, name: record.name(), color: record.color() });
}

/**
 * シートの値を取り込む値にする。アックスが半角に読み替える全角の文字（`！` から `～` まで）だけを半角にし、
 * 全角の空白などほかの文字はそのまま残す。
 *
 * @param sheetValue シートの値
 * @returns 取り込む値
 */
function importedValueOf(sheetValue: string): string {
  return toHalfWidth(sheetValue);
}
