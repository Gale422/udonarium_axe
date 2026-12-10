// 神我狩のコマの中身の組み立ての単体テスト。
// ダイスボットと、表の名前のある行の選び方と、ゲームデータの作り方が名前のある行から作った順のゲームデータと、
// 神我狩のパレットの見出しの並びの設定の順に並べたパレットの見出しを、コマの中身にすることを確かめる。
import type { KamigakariCharacter } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import {
  kamigakariNamedRowsOf,
  kamigakariPieceContentsOf,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-contents';
import { KAMIGAKARI_PALETTE_ORDER } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-order';
import { kamigakariGameDataOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-sheet-layout';
import { KAMIGAKARI_TIMING_GROUP_NAMES } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-timing-group';
import {
  ARMS_TABLE_COLUMNS,
  charasheetKamigakariCharacterOf,
  CONNECTION_TABLE_COLUMNS,
  ITEM_TABLE_COLUMNS,
  kamigakariCharasheet,
  SKILL_TABLE_COLUMNS,
} from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';
import { describePaletteOrder } from '@axe/testing/sheet-import/palette-order-cases';
import { withTable } from '@axe/testing/sheet-import/sheet-changes';

/**
 * 架空のシートの土台から、4 つの表のどれにも名前のある行と名前の空の行を持つ神我狩のキャラクターを読む。
 *
 * @returns 神我狩のキャラクター
 */
const fullCharacter = (): KamigakariCharacter => charasheetKamigakariCharacterOf(kamigakariCharasheet());

/**
 * 架空のシートの土台の特性とタレントの表を、タイミングがまとまりの名前の 8 つの特性とタレントにした
 * 神我狩のキャラクターを読む。8 つのまとまりに 1 つずつ入る。
 *
 * @returns 神我狩のキャラクター
 */
const allTimingsCharacter = (): KamigakariCharacter =>
  charasheetKamigakariCharacterOf(
    kamigakariCharasheet(
      withTable(
        SKILL_TABLE_COLUMNS,
        KAMIGAKARI_TIMING_GROUP_NAMES.map((timing) => [`試しの${timing}技`, timing, '', '', '', '', '', ''])
      )
    )
  );

describe('基本の項目（神我狩の仕様書「基本の項目」）', () => {
  it('ダイスボットは神我狩（Kamigakari）', () => {
    expect(kamigakariPieceContentsOf(fullCharacter()).dicebot).toBe('Kamigakari');
  });
});

describe('キャラクターシートのゲームデータ（神我狩の仕様書「キャラクターシートのゲームデータ」）', () => {
  it('ゲームデータは、ゲームデータの作り方が表の名前のある行から作った仕様書の順のまま（並びの設定で並べ替えない）', () => {
    const character = fullCharacter();
    const { gameData } = kamigakariPieceContentsOf(character);
    expect(gameData.map((section) => section.name)).toEqual([
      'リソース',
      '能力値',
      '戦闘能力値',
      '武器',
      '特性とタレント',
      '所持品',
      'コネクション',
      'プロフィール',
    ]);
    expect(gameData).toEqual(kamigakariGameDataOf(character, kamigakariNamedRowsOf(character)));
  });

  /** 表ごとの、選んだ行の名前（表の順） */
  type NamedRowNames = {
    weapons: readonly string[];
    talents: readonly string[];
    items: readonly string[];
    connections: readonly string[];
  };

  /** 名前のある行の組。期待値は表ごとの選んだ行の名前で、引数は 4 つの表のどれにも使う行の名前の並び */
  type NamedRowsCase = { expected: NamedRowNames; params: [readonly string[]] };

  /**
   * 4 つの表のどれにも同じ名前の並びを選んだ時の、表ごとの選んだ行の名前を作る。
   *
   * @param names 選んだ行の名前（表の順）
   * @returns 表ごとの選んだ行の名前
   */
  const inEveryTable = (names: readonly string[]): NamedRowNames => ({
    weapons: names,
    talents: names,
    items: names,
    connections: names,
  });

  /**
   * 武器と盾と特性とタレントと所持品とコネクションの表の行の名前を、どれも渡した名前の並びにした架空のキャラクターから、
   * 表の名前のある行を選び、表ごとに選んだ行の名前を読む。名前のほかの列は空の文字にする。
   *
   * @param names 4 つの表のどれにも使う行の名前（表の順）
   * @returns 表ごとの選んだ行の名前
   */
  const namedRowNamesOf = (names: readonly string[]): NamedRowNames => {
    const rows = names.map((name) => [name]);
    const character = charasheetKamigakariCharacterOf(
      kamigakariCharasheet(
        withTable(ARMS_TABLE_COLUMNS, rows),
        withTable(SKILL_TABLE_COLUMNS, rows),
        withTable(ITEM_TABLE_COLUMNS, rows),
        withTable(CONNECTION_TABLE_COLUMNS, rows)
      )
    );
    const named = kamigakariNamedRowsOf(character);
    return {
      weapons: named.weapons.map((row) => row.name),
      talents: named.talents.map((row) => row.name),
      items: named.items.map((row) => row.name),
      connections: named.connections.map((row) => row.name),
    };
  };

  it.each<NamedRowsCase>([
    { expected: inEveryTable(['試しの刀', '試しの盾']), params: [['試しの刀', '試しの盾']] },
    { expected: inEveryTable(['試しの刀', '試しの盾']), params: [['試しの刀', '', '試しの盾', '']] },
  ])('行の名前が $params の表の名前のある行の名前は $expected（代表的な値）', ({ expected, params }) => {
    const actual = namedRowNamesOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<NamedRowsCase>([
    // 名前の空の文字のすぐ外側の、1 文字の名前
    { expected: inEveryTable(['刀']), params: [['刀']] },
  ])('行の名前が $params の表の名前のある行の名前は $expected（境界値）', ({ expected, params }) => {
    const actual = namedRowNamesOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<NamedRowsCase>([
    // 空白だけの名前も、空の文字でないので選ぶ
    { expected: inEveryTable([' ', '　']), params: [[' ', '　']] },
    // 同じ名前の行も、1 つにまとめずに全部選ぶ
    { expected: inEveryTable(['試しの刀', '試しの刀']), params: [['試しの刀', '試しの刀']] },
  ])('行の名前が $params の表の名前のある行の名前は $expected（間違えやすいケース）', ({ expected, params }) => {
    const actual = namedRowNamesOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<NamedRowsCase>([
    // 「名前が空の文字でない」を破る
    { expected: inEveryTable([]), params: [['', '']] },
    // 行のない表
    { expected: inEveryTable([]), params: [[]] },
  ])('定義の外の行の名前 $params の表の名前のある行の名前は $expected（エラーケース）', ({ expected, params }) => {
    const actual = namedRowNamesOf(...params);
    expect(actual).toEqual(expected);
  });
});

describe('チャットパレット（神我狩の仕様書「チャットパレット」）', () => {
  // 8 つのタイミングのまとまりに特性とタレントを持つキャラクターは、設定の特性とタレントの中の見出しを全部作る。
  // 名前のある特性とタレントがなければ、特性とタレントの見出しを作らない
  describePaletteOrder({
    game: '神我狩',
    order: KAMIGAKARI_PALETTE_ORDER,
    contentsOf: kamigakariPieceContentsOf,
    fullCharacter: allTimingsCharacter,
    sparseCharacter: () =>
      charasheetKamigakariCharacterOf(
        kamigakariCharasheet(withTable(SKILL_TABLE_COLUMNS, [['', '', '', '', '', '', '（効果の続き）', '']]))
      ),
    absentBlocks: ['特性とタレント'],
  });

  it('設定の初めの見出しの並びは、仕様書の順', () => {
    expect(KAMIGAKARI_PALETTE_ORDER).toEqual({
      paletteBlocks: [
        '判定',
        '判定（目標値）',
        '受動判定',
        '受動判定（目標値）',
        '能動判定',
        'リソース操作',
        '特性とタレント',
        '表',
        'バフ操作',
      ],
      paletteGroups: {
        特性とタレント: [
          '【開始】',
          '【準備】',
          '【攻撃】',
          '【防御】',
          '【終了】',
          '【特殊】',
          '【常時】',
          '【その他】',
        ],
      },
    });
  });
});
