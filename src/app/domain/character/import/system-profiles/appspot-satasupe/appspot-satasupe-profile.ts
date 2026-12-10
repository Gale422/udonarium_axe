/**
 * 倉庫のサタスペの取り込み。
 *
 * キャラクターシート倉庫のサタスペのシートを、倉庫の記録と、天分値とサイフの項目での見分けと、
 * 倉庫のサタスペの読み手と、サタスペのコマの中身の組み立ての組で取り込む。
 */
import { AppspotRecord } from '@axe/domain/character/import/appspot-record';
import { readAppspotSatasupeCharacter } from '@axe/domain/character/import/system-profiles/appspot-satasupe/appspot-satasupe-reader';
import type { SatasupeCharacter } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import { satasupePieceContentsOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-piece-contents';
import type { SheetImportSiteGame } from '@axe/domain/character/import/system-profiles/sheet-import-dispatch';

/** 倉庫のサタスペのデータにだけある項目（天分値とサイフ）の道筋 */
const SATASUPE_ONLY_ITEMS = ['base.gift', 'cond.wallet'] as const;

/** 倉庫のサタスペの取り込み。天分値の項目とサイフの項目がどちらもあるデータを、サタスペのシートと見分ける */
export const APPSPOT_SATASUPE_IMPORT: SheetImportSiteGame<AppspotRecord, SatasupeCharacter> = {
  sourceFormat: 'appspot',
  recordOf: (parsed, fetchedUrl) => new AppspotRecord(parsed, fetchedUrl),
  // 倉庫のサーバーは、アドレスのシステム名とデータを照らさないので、データの中身で見分ける
  recognizes: (record) => SATASUPE_ONLY_ITEMS.every((path) => record.has(path)),
  read: readAppspotSatasupeCharacter,
  build: satasupePieceContentsOf,
};
