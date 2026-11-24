// 神我狩のコマの中身の組み立ての単体テスト。
// 欄とパレットの見出しのかたまりと、それぞれの中の見出しが、神我狩の並びの設定の順に並ぶことを確かめる。
import { KamigakariCharacter } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import {
  kamigakariPieceContentsOf,
  kamigakariUnorderedPieceContentsOf,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-contents';
import { KAMIGAKARI_PIECE_ORDER } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-order';
import {
  charasheetKamigakariCharacterOf,
  kamigakariCharasheet,
} from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';
import { describePieceOrder } from '@axe/testing/sheet-import/piece-order-cases';

/**
 * 全部の欄と見出しのかたまりを作る、架空のキャラクターを作る。
 *
 * @returns 神我狩のキャラクター
 */
const fullCharacter = (): KamigakariCharacter => charasheetKamigakariCharacterOf(kamigakariCharasheet());

describePieceOrder({
  game: '神我狩',
  order: KAMIGAKARI_PIECE_ORDER,
  unorderedContentsOf: kamigakariUnorderedPieceContentsOf,
  contentsOf: kamigakariPieceContentsOf,
  fullCharacter,
  sparseCharacter: () => ({ ...fullCharacter(), weapons: [], talents: [], items: [], connections: [] }),
  absentSections: ['武器', '特性とタレント', '所持品', 'コネクション'],
  absentBlocks: ['特性とタレント'],
  rowGroupSections: ['武器', '特性とタレント', '所持品', 'コネクション'],
});
