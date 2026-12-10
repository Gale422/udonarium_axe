/**
 * ゆとシートのアリアンロッド2E の取り込み。
 *
 * ゆとシートのアリアンロッド2E の PC のシートを、ゆとシートの記録と、シートのアドレスとシートの種類での見分けと、
 * ゆとシートのアリアンロッド2E の読み手と、アリアンロッド2E のコマの中身の組み立ての組で取り込む。
 */
import type { Ar2eCharacter } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { ar2ePieceContentsOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-piece-contents';
import type { SheetImportSiteGame } from '@axe/domain/character/import/system-profiles/sheet-import-dispatch';
import { readYtsheetAr2eCharacter } from '@axe/domain/character/import/system-profiles/ytsheet-ar2e/ytsheet-ar2e-reader';
import { YtsheetRecord } from '@axe/domain/character/import/ytsheet-record';

/** アリアンロッド2E のシートのアドレスに入る部分 */
const AR2E_SHEET_PATH = '/ar2e/';

/**
 * ゆとシートのアリアンロッド2E の取り込み。シートのアドレスがアリアンロッド2E の印を含み、
 * シートの種類が空の文字のデータを、アリアンロッド2E の PC のシートと見分ける
 */
export const YTSHEET_AR2E_IMPORT: SheetImportSiteGame<YtsheetRecord, Ar2eCharacter> = {
  sourceFormat: 'ytsheet',
  recordOf: (parsed) => new YtsheetRecord(parsed),
  // 種類はエネミーとギルドのシートにだけあるので、種類が空の文字のシートを PC のシートとする
  recognizes: (record) => record.sheetUrl().includes(AR2E_SHEET_PATH) && record.text('type') === '',
  read: readYtsheetAr2eCharacter,
  build: ar2ePieceContentsOf,
};
