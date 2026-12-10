/**
 * アリアンロッド2E のパレットの見出しの並びの設定。
 *
 * このフォークの設定ファイルのアリアンロッド2E の項目を、パレットの見出しの並びの設定として読む。
 */
import type { PaletteOrder } from '@axe/domain/character/import/sheet-import-palette-order';
import FORK_SETTINGS from '@axe/domain/fork-settings/fork-settings.json';

/** アリアンロッド2E のパレットの見出しの並びの設定。並びをその場で書き換えて確かめられるように凍らせない */
export const AR2E_PALETTE_ORDER: PaletteOrder = FORK_SETTINGS.sheetImport.pieceOrders.ar2e;
