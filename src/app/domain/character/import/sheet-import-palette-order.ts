/**
 * パレットの見出しの並びの設定と並べ方。
 *
 * ゲームごとに見出しと見出しの中の見出しを並べる名前の順を持つ設定の形と、見出しをその順に並べる処理。
 * 設定にない名前の見出しは設定にある見出しの後ろに渡した順で並べる。どのゲームも知らない。
 */
import type { PaletteBlock } from '@axe/domain/character/import/imported-palette-blocks';
import { orderedByNames } from '@axe/domain/character/import/ordered-by-names';

/** パレットの見出しの並びの設定。どの並びも名前を並べる順に書いた並び */
export interface PaletteOrder {
  /** 見出しの名前 */
  readonly paletteBlocks: readonly string[];
  /** 見出しの名前ごとの見出しの中の見出しの名前 */
  readonly paletteGroups: Readonly<Record<string, readonly string[]>>;
}

/**
 * パレットの見出しと見出しの中の見出しを並びの設定の名前の順に並べる。
 * 設定にない名前の見出しは設定にある見出しの後ろに渡した順で並べる。行と見出しの名前は変えない。
 *
 * @param headings パレットの見出し
 * @param order 並びの設定
 * @returns 並べたパレットの見出し。どの見出しも見出しの中の見出しの並びを持ち、渡した見出しになければ空の並びを持つ
 */
export function orderedPaletteHeadingsOf(headings: readonly PaletteBlock[], order: PaletteOrder): PaletteBlock[] {
  return orderedByNames(headings, (block) => block.heading, order.paletteBlocks).map((block) => ({
    ...block,
    groups: orderedByNames(block.groups ?? [], (group) => group.heading, namesFor(order.paletteGroups, block.heading)),
  }));
}

/**
 * 名前ごとの名前の並びから、1 つの名前の並びを引く。
 *
 * @param lists 名前ごとの名前の並び
 * @param name 引く名前。どんな文字でもよい
 * @returns その名前の並び。その名前の並びがなければ、空の並び
 */
function namesFor(lists: Readonly<Record<string, readonly string[]>>, name: string): readonly string[] {
  return Object.hasOwn(lists, name) ? lists[name] : [];
}
