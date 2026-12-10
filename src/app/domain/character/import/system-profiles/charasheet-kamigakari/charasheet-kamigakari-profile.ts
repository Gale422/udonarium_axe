/**
 * 保管所の神我狩の取り込み。
 *
 * キャラクター保管所の神我狩のシートを、保管所の記録と、システムの印での見分けと、
 * 保管所の神我狩の読み手と、神我狩のコマの中身の組み立ての組で取り込む。
 */
import { CharasheetRecord } from '@axe/domain/character/import/charasheet-record';
import { readCharasheetKamigakariCharacter } from '@axe/domain/character/import/system-profiles/charasheet-kamigakari/charasheet-kamigakari-reader';
import type { KamigakariCharacter } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import { kamigakariPieceContentsOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-contents';
import type { SheetImportSiteGame } from '@axe/domain/character/import/system-profiles/sheet-import-dispatch';

/** キャラクター保管所の神我狩のデータのシステムの印 */
const KAMIGAKARI_GAME = 'kmgkr';

/** 保管所の神我狩の取り込み。システムの印が神我狩の印のデータを、神我狩のシートと見分ける */
export const CHARASHEET_KAMIGAKARI_IMPORT: SheetImportSiteGame<CharasheetRecord, KamigakariCharacter> = {
  sourceFormat: 'charasheet',
  recordOf: (parsed) => new CharasheetRecord(parsed),
  recognizes: (record) => record.game() === KAMIGAKARI_GAME,
  read: readCharasheetKamigakariCharacter,
  build: kamigakariPieceContentsOf,
};
