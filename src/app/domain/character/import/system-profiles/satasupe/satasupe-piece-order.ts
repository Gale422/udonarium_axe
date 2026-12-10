/**
 * サタスペのパレットの見出しの並びの設定。
 *
 * このフォークの設定ファイルのサタスペの項目を、パレットの見出しの並びの設定として読む。
 */
import type { PaletteOrder } from '@axe/domain/character/import/sheet-import-palette-order';
import FORK_SETTINGS from '@axe/domain/fork-settings/fork-settings.json';

/** サタスペのパレットの見出しの並びの設定 */
export const SATASUPE_PALETTE_ORDER: PaletteOrder = FORK_SETTINGS.sheetImport.pieceOrders.satasupe;
