/**
 * 神我狩のパレットの見出しの並びの設定。
 *
 * このフォークの設定ファイルの神我狩の項目を、パレットの見出しの並びの設定として読む。
 */
import type { PaletteOrder } from '@axe/domain/character/import/sheet-import-palette-order';
import FORK_SETTINGS from '@axe/domain/fork-settings/fork-settings.json';

/** 神我狩のパレットの見出しの並びの設定。並びをその場で書き換えて確かめられるように凍らせない */
export const KAMIGAKARI_PALETTE_ORDER: PaletteOrder = FORK_SETTINGS.sheetImport.pieceOrders.kamigakari;
