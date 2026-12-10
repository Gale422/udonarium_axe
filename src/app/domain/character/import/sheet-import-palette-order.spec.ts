// パレットの見出しの並びの設定と並べ方の単体テスト。
// パレットの見出しと見出しの中の見出しを、並びの設定の名前の順に並べる処理を確かめる。
// 並びの設定のテスト一式を、架空のゲームの組み立てと並びの設定で流す。
import { PaletteBlock } from '@axe/domain/character/import/imported-palette-blocks';
import { orderedPaletteHeadingsOf, PaletteOrder } from '@axe/domain/character/import/sheet-import-palette-order';
import {
  FICTIONAL_PALETTE_ORDER,
  FICTIONAL_SITE_GAME,
  fictionalSheet,
} from '@axe/testing/sheet-import/fictional-sheet-import';
import { describePaletteOrder } from '@axe/testing/sheet-import/palette-order-cases';
import { SheetData, withoutKeys } from '@axe/testing/sheet-import/sheet-changes';

/**
 * 名前と見出しの中の見出しの名前だけを持つ見出しを作る。
 *
 * @param heading 見出しの名前
 * @param groups 見出しの中の見出しの名前
 * @returns 行のない見出し
 */
const blockOf = (heading: string, groups: readonly string[]): PaletteBlock => ({
  heading,
  lines: [],
  groups: groups.map((group) => ({ heading: group, lines: [] })),
});

/**
 * 見出しの名前を並べる。
 *
 * @param blocks 見出し
 * @returns 見出しの名前の並び
 */
const blockNamesOf = (blocks: readonly PaletteBlock[]): string[] => blocks.map((block) => block.heading);

/**
 * 見出しの中の見出しの名前を並べる。
 *
 * @param block 見出し
 * @returns 見出しの中の見出しの名前の並び
 */
const groupNamesOf = (block: PaletteBlock): string[] => (block.groups ?? []).map((group) => group.heading);

describe('パレットの見出しの並べ方（共通の仕様書「取り込んだコマのチャットパレット」）', () => {
  it('見出しを設定の順に並べる', () => {
    const order: PaletteOrder = { paletteBlocks: ['判定', '技', '変数'], paletteGroups: {} };
    const headings: PaletteBlock[] = [
      { heading: '変数', lines: [] },
      { heading: '判定', lines: [] },
      { heading: '技', lines: [] },
    ];
    expect(blockNamesOf(orderedPaletteHeadingsOf(headings, order))).toEqual(['判定', '技', '変数']);
  });

  it('見出しの中の見出しを設定の順に並べる', () => {
    const order: PaletteOrder = { paletteBlocks: [], paletteGroups: { 技: ['【開始】', '【常時】', '【終了】'] } };
    const [block] = orderedPaletteHeadingsOf([blockOf('技', ['【終了】', '【開始】', '【常時】'])], order);
    expect(groupNamesOf(block)).toEqual(['【開始】', '【常時】', '【終了】']);
  });

  it('設定にない見出しと見出しの中の見出しは設定にあるものの後ろに渡した順で並べる', () => {
    const order: PaletteOrder = { paletteBlocks: ['判定', '技'], paletteGroups: { 技: ['【開始】', '【終了】'] } };
    const ordered = orderedPaletteHeadingsOf(
      [
        blockOf('ほかB', []),
        blockOf('技', ['【別B】', '【終了】', '【別A】', '【開始】']),
        blockOf('ほかA', []),
        blockOf('判定', []),
      ],
      order
    );
    expect(blockNamesOf(ordered)).toEqual(['判定', '技', 'ほかB', 'ほかA']);
    expect(groupNamesOf(ordered[1])).toEqual(['【開始】', '【終了】', '【別B】', '【別A】']);
  });

  it('設定にあって作らなかった名前は飛ばす', () => {
    const order: PaletteOrder = {
      paletteBlocks: ['判定', '技', '変数'],
      paletteGroups: { 技: ['【開始】', '【常時】', '【終了】'] },
    };
    const ordered = orderedPaletteHeadingsOf([blockOf('変数', []), blockOf('技', ['【終了】', '【開始】'])], order);
    expect(blockNamesOf(ordered)).toEqual(['技', '変数']);
    expect(groupNamesOf(ordered[0])).toEqual(['【開始】', '【終了】']);
  });

  it('見出しの中の見出しの並びが設定にない見出しは見出しの中の見出しを渡した順のまま並べる', () => {
    const order: PaletteOrder = { paletteBlocks: ['技', '呪文'], paletteGroups: { 技: ['【開始】', '【終了】'] } };
    const [block] = orderedPaletteHeadingsOf([blockOf('呪文', ['【終了】', '【開始】'])], order);
    expect(groupNamesOf(block)).toEqual(['【終了】', '【開始】']);
  });

  it('行と名前は変えない', () => {
    const headings: PaletteBlock[] = [
      {
        heading: ' 技 ',
        lines: ['2D6 ≪試しの技≫', '', '//--- 直に書いた見出し'],
        groups: [
          { heading: '【開始】', lines: ['a', ''] },
          { heading: '', lines: [] },
        ],
      },
      { heading: '判定', lines: ['2D6'], groups: [] },
    ];
    const order: PaletteOrder = { paletteBlocks: ['判定', ' 技 '], paletteGroups: { ' 技 ': ['【開始】', ''] } };
    expect(orderedPaletteHeadingsOf(headings, order)).toEqual([headings[1], headings[0]]);
  });

  it('見出しの中の見出しの並びを持たない見出しには空の並びを持たせる', () => {
    const order: PaletteOrder = { paletteBlocks: ['判定'], paletteGroups: {} };
    expect(orderedPaletteHeadingsOf([{ heading: '判定', lines: ['2D6'] }], order)).toStrictEqual([
      { heading: '判定', lines: ['2D6'], groups: [] },
    ]);
  });

  /**
   * 渡した名前の見出しと見出し「判定」をこの順に渡し、見出し「判定」だけを書いた並びの設定で並べる。
   * 渡した名前の見出しは見出しの中の見出し「B」と「A」をこの順に持つ。
   *
   * @param name 見出しの名前
   * @returns 並べた見出しの名前と、並べた 2 番目の見出しの見出しの中の見出しの名前
   */
  const orderedAfterJudgeOf = (name: string) => {
    const order: PaletteOrder = { paletteBlocks: ['判定'], paletteGroups: {} };
    const ordered = orderedPaletteHeadingsOf([blockOf(name, ['B', 'A']), blockOf('判定', [])], order);
    return { blocks: blockNamesOf(ordered), groups: groupNamesOf(ordered[1]) };
  };

  it.each<{ expected: { blocks: string[]; groups: string[] }; params: [string] }>([
    // どのオブジェクトも持つ項目「constructor」と同じ名前
    { expected: { blocks: ['判定', 'constructor'], groups: ['B', 'A'] }, params: ['constructor'] },
    // どのオブジェクトも持つ項目「__proto__」と同じ名前
    { expected: { blocks: ['判定', '__proto__'], groups: ['B', 'A'] }, params: ['__proto__'] },
  ])('設定にない名前 $params の見出しを並べると $expected（間違えやすいケース）', ({ expected, params }) => {
    const actual = orderedAfterJudgeOf(...params);
    expect(actual).toEqual(expected);
  });
});

/**
 * 架空のゲームのシートを、取ってきたアドレスなしで架空のゲームの読み手に通してキャラクターにする。
 *
 * @param sheet 架空のゲームのシートのデータ
 * @returns 架空のゲームのキャラクター
 */
const fictionalCharacterOf = (sheet: SheetData) =>
  FICTIONAL_SITE_GAME.read(FICTIONAL_SITE_GAME.recordOf(sheet, undefined));

describePaletteOrder({
  game: '架空のゲーム',
  order: FICTIONAL_PALETTE_ORDER,
  contentsOf: FICTIONAL_SITE_GAME.build,
  fullCharacter: () => fictionalCharacterOf(fictionalSheet()),
  sparseCharacter: () => fictionalCharacterOf(fictionalSheet(withoutKeys('技1', '技2'))),
  absentBlocks: ['技'],
});
