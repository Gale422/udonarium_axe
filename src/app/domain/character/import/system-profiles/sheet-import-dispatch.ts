/** 取り込めるサイトとゲームの組と、貼られたデータの振り分け */
import { AppspotRecord } from '@axe/domain/character/import/appspot-record';
import { CharasheetRecord } from '@axe/domain/character/import/charasheet-record';
import type { ImportedCharacter } from '@axe/domain/character/import/imported-character';
import { type SheetImport, sheetImportOf } from '@axe/domain/character/import/sheet-import-flow';
import { readAppspotSatasupeCharacter } from '@axe/domain/character/import/system-profiles/appspot-satasupe/appspot-satasupe-reader';
import { ar2ePieceContentsOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-piece-contents';
import { readCharasheetAr2eCharacter } from '@axe/domain/character/import/system-profiles/charasheet-ar2e/charasheet-ar2e-reader';
import { readCharasheetKamigakariCharacter } from '@axe/domain/character/import/system-profiles/charasheet-kamigakari/charasheet-kamigakari-reader';
import { kamigakariPieceContentsOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-contents';
import { satasupePieceContentsOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-piece-contents';
import { readTsuduriKamigakariCharacter } from '@axe/domain/character/import/system-profiles/tsuduri-kamigakari/tsuduri-kamigakari-reader';
import { readYtsheetAr2eCharacter } from '@axe/domain/character/import/system-profiles/ytsheet-ar2e/ytsheet-ar2e-reader';
import { TsuduriRecord } from '@axe/domain/character/import/tsuduri-record';
import { YtsheetRecord } from '@axe/domain/character/import/ytsheet-record';

/** 取り込めるサイトとゲームの組 */
const SHEET_IMPORTS: readonly SheetImport[] = [
  sheetImportOf({
    sourceFormat: 'charasheet',
    recordOf: (parsed) => new CharasheetRecord(parsed),
    recognizes: (record) => record.text('game') === 'ara2',
    read: readCharasheetAr2eCharacter,
    build: ar2ePieceContentsOf,
  }),
  sheetImportOf({
    sourceFormat: 'charasheet',
    recordOf: (parsed) => new CharasheetRecord(parsed),
    recognizes: (record) => record.text('game') === 'kmgkr',
    read: readCharasheetKamigakariCharacter,
    build: kamigakariPieceContentsOf,
  }),
  sheetImportOf({
    sourceFormat: 'tsuduri',
    recordOf: (parsed) => new TsuduriRecord(parsed),
    recognizes: (record) => record.text('site') === 'tsuduri' && record.text('game') === 'kamigakari',
    read: readTsuduriKamigakariCharacter,
    build: kamigakariPieceContentsOf,
  }),
  sheetImportOf({
    sourceFormat: 'appspot',
    recordOf: (parsed, fetchedUrl) => new AppspotRecord(parsed, fetchedUrl),
    // 倉庫のデータはゲームの名前を持たないので、サタスペのシートにだけある天分値とサイフの項目で見分ける
    recognizes: (record) => record.has('base.gift') && record.has('cond.wallet'),
    read: readAppspotSatasupeCharacter,
    build: satasupePieceContentsOf,
  }),
  sheetImportOf({
    sourceFormat: 'ytsheet',
    recordOf: (parsed) => new YtsheetRecord(parsed),
    // シートの種類はエネミーとギルドのシートにだけ入っている
    recognizes: (record) => record.sheetUrl().includes('/ar2e/') && record.text('type') === '',
    read: readYtsheetAr2eCharacter,
    build: ar2ePieceContentsOf,
  }),
];

/**
 * シートのデータを、最初に見分けたサイトとゲームの組で取り込む。
 * @param parsed JSON を読んだ後のシートのデータ
 * @param fetchedUrl データを取ってきたアドレス
 * @returns 正規化モデル。どの組も見分けなければ null
 */
export function parseSheetImport(parsed: unknown, fetchedUrl?: string): ImportedCharacter | null {
  for (const importSheet of SHEET_IMPORTS) {
    const imported = importSheet(parsed, fetchedUrl);
    if (imported) return imported;
  }
  return null;
}
