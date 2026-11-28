// サタスペのコマの中身の組み立ての単体テスト。
// 欄とパレットの見出しのかたまりと、それぞれの中の見出しが、サタスペの並びの設定の順に並ぶことを確かめる。
import {
  satasupePieceContentsOf,
  satasupeUnorderedPieceContentsOf,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-piece-contents';
import { SATASUPE_PIECE_ORDER } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-piece-order';
import { satasupeCharacterOf, satasupeSheet } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { describePieceOrder } from '@axe/testing/sheet-import/piece-order-cases';
import { withValueAt } from '@axe/testing/sheet-import/sheet-changes';

describePieceOrder({
  game: 'サタスペ',
  order: SATASUPE_PIECE_ORDER,
  unorderedContentsOf: satasupeUnorderedPieceContentsOf,
  contentsOf: satasupePieceContentsOf,
  fullCharacter: () => satasupeCharacterOf(satasupeSheet()),
  sparseCharacter: () =>
    satasupeCharacterOf(
      satasupeSheet(withValueAt('vehicles', []), withValueAt('weapons', []), withValueAt('karma', []))
    ),
  absentSections: ['乗物', '武器', 'カルマ'],
  absentBlocks: [],
  rowGroupSections: ['乗物', '武器', 'カルマ'],
});

describe('サタスペのコマの中身の色', () => {
  it.each([[''], ['#369'], ['#336699']])('キャラクターのチャットの色 %j を、コマの中身の色にする', (color) => {
    expect(satasupePieceContentsOf({ ...satasupeCharacterOf(satasupeSheet()), color }).color).toBe(color);
  });
});
