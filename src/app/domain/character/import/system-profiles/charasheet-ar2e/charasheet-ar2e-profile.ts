/**
 * 保管所のアリアンロッド2E の取り込み。
 *
 * キャラクター保管所のアリアンロッド2E のシートを、保管所の記録と、システムの印での見分けと、
 * 保管所のアリアンロッド2E の読み手と、アリアンロッド2E のコマの中身の組み立ての組で取り込む。
 */
import { CharasheetRecord } from '@axe/domain/character/import/charasheet-record';
import type { Ar2eCharacter } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { ar2ePieceContentsOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-piece-contents';
import { readCharasheetAr2eCharacter } from '@axe/domain/character/import/system-profiles/charasheet-ar2e/charasheet-ar2e-reader';
import type { SheetImportSiteGame } from '@axe/domain/character/import/system-profiles/sheet-import-dispatch';

/** キャラクター保管所のアリアンロッド2E のデータのシステムの印 */
const AR2E_GAME = 'ara2';

/** 保管所のアリアンロッド2E の取り込み。システムの印がアリアンロッド2E の印のデータを、アリアンロッド2E のシートと見分ける */
export const CHARASHEET_AR2E_IMPORT: SheetImportSiteGame<CharasheetRecord, Ar2eCharacter> = {
  sourceFormat: 'charasheet',
  recordOf: (parsed) => new CharasheetRecord(parsed),
  recognizes: (record) => record.game() === AR2E_GAME,
  read: readCharasheetAr2eCharacter,
  build: ar2ePieceContentsOf,
};
