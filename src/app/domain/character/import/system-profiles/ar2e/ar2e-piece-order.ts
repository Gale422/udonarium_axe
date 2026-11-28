/**
 * アリアンロッド2E のコマの中身の並びの設定。
 *
 * 欄、欄の中の見出し、パレットの見出しのかたまり、かたまりの中の見出しの名前の並び。
 */
import { PieceOrder } from '@axe/domain/character/import/dedicated-piece-order';
import FORK_SETTINGS from '@axe/domain/fork-settings/fork-settings.json';

/** アリアンロッド2E のコマの中身の並びの設定 */
export const AR2E_PIECE_ORDER: PieceOrder = FORK_SETTINGS.sheetImport.pieceOrders.ar2e;
