/**
 * アリアンロッド2E のコマの中身の並びの設定。
 *
 * 並びの設定ファイルに書いた、欄、欄の中の見出し、パレットの見出しのかたまり、かたまりの中の見出しの名前の並び。
 */
import { PieceOrder } from '@axe/domain/character/import/dedicated-piece-order';
import ORDER from '@axe/domain/character/import/system-profiles/ar2e/ar2e-piece-order.json';

/** アリアンロッド2E のコマの中身の並びの設定 */
export const AR2E_PIECE_ORDER: PieceOrder = ORDER;
