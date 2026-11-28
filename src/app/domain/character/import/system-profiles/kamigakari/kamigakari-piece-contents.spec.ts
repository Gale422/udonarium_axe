// 神我狩のコマの中身の組み立ての単体テスト。
// 欄とパレットの見出しのかたまりと、それぞれの中の見出しが、神我狩の並びの設定の順に並ぶことを確かめる。
import { KamigakariCharacter } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import {
  kamigakariPieceContentsOf,
  kamigakariUnorderedPieceContentsOf,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-contents';
import { KAMIGAKARI_PIECE_ORDER } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-order';
import {
  ARMS_TABLE_COLUMNS,
  charasheetKamigakariCharacterOf,
  ITEM_TABLE_COLUMNS,
  kamigakariCharasheet,
  SKILL_TABLE_COLUMNS,
} from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';
import { describePieceOrder } from '@axe/testing/sheet-import/piece-order-cases';
import { withTable } from '@axe/testing/sheet-import/sheet-changes';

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

describe('神我狩のシートのデータから作る見出しの名前（仕様書「神我狩のシートのデータから作る見出しの名前」）', () => {
  /** 同じ名前の行と、全角と改行だけが違う同じ名前の行を並べた、表の行の名前の列 */
  const NAMES = [['試しの技'], ['試しの技'], ['Ａ技\n改'], ['A技 改']];

  /**
   * 武器、特性とタレント、所持品の表の行の名前を、どれも NAMES にした架空のキャラクターの欄の、中の見出しの名前を読む。
   *
   * @param label 欄の名前
   * @returns 中の見出しの名前の並び
   */
  const rowNamesOf = (label: string): string[] => {
    const character = charasheetKamigakariCharacterOf(
      kamigakariCharasheet(
        withTable(ARMS_TABLE_COLUMNS, NAMES),
        withTable(SKILL_TABLE_COLUMNS, NAMES),
        withTable(ITEM_TABLE_COLUMNS, NAMES)
      )
    );
    const section = kamigakariUnorderedPieceContentsOf(character).sections.find((s) => s.label === label)!;
    return section.groups.map((group) => group.label);
  };

  it.each([['武器'], ['所持品']])(
    '%s の行の名前は、改行を空白に、全角を半角にし、同じ名前の 2 つ目から番号を付ける',
    (label) => {
      expect(rowNamesOf(label)).toEqual(['試しの技', '試しの技(2)', 'A技 改', 'A技 改(2)']);
    }
  );

  it('特性とタレントの行の名前は、改行を空白に、全角を半角にし、同じ名前でも番号を付けない', () => {
    expect(rowNamesOf('特性とタレント')).toEqual(['試しの技', '試しの技', 'A技 改', 'A技 改']);
  });
});

describe('神我狩のコマの中身の色', () => {
  it.each([[''], ['#369'], ['#336699']])('キャラクターのチャットの色 %j を、コマの中身の色にする', (color) => {
    expect(kamigakariPieceContentsOf({ ...fullCharacter(), color }).color).toBe(color);
  });
});
