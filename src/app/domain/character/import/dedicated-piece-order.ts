/**
 * コマの中身の並びの設定。
 *
 * 専用の取り込みのゲームごとに、欄と、欄の中の見出しと、パレットの見出しのかたまりと、かたまりの中の見出しを並べる順を、
 * 画面に出る名前の並びで持つ設定の形と、並べる前のコマの中身をその順に並べて、専用の取り込みのコマの中身にする処理。
 * どのゲームも知らない。
 */
import { DedicatedPieceContents } from '@axe/domain/character/import/dedicated-piece-contents';
import { paletteTextOf } from '@axe/domain/character/import/imported-palette-blocks';
import { orderedByNames } from '@axe/domain/character/import/ordered-by-names';
import { UnorderedPieceContents } from '@axe/domain/character/import/unordered-piece-contents';

/** コマの中身の並びの設定。どの並びも、画面に出る名前を、並べる順に書いた並び */
export interface PieceOrder {
  /** 欄の名前 */
  readonly sections: readonly string[];
  /** 欄の名前ごとの、欄の中の見出しの名前 */
  readonly sectionGroups: Readonly<Record<string, readonly string[]>>;
  /** パレットの見出しのかたまりの見出しの名前 */
  readonly paletteBlocks: readonly string[];
  /** パレットの見出しのかたまりの見出しの名前ごとの、かたまりの中の見出しの名前 */
  readonly paletteGroups: Readonly<Record<string, readonly string[]>>;
}

/**
 * 欄と、欄の中の見出しと、見出しのかたまりと、かたまりの中の見出しを、それぞれの名前で、並びの設定の順に並べ、
 * 見出しのかたまりをパレットの文にして、専用の取り込みのコマの中身にする。
 *
 * @param unordered 並べる前のコマの中身
 * @param order 並びの設定
 * @returns 専用の取り込みのコマの中身
 */
export function orderedPieceContentsOf(unordered: UnorderedPieceContents, order: PieceOrder): DedicatedPieceContents {
  const sections = orderedByNames(unordered.sections, (section) => section.label, order.sections).map((section) => ({
    ...section,
    groups: orderedByNames(section.groups, (group) => group.label, namesFor(order.sectionGroups, section.label)),
  }));
  const blocks = orderedByNames(unordered.paletteBlocks, (block) => block.heading, order.paletteBlocks).map(
    (block) => ({
      ...block,
      groups: orderedByNames(
        block.groups ?? [],
        (group) => group.heading,
        namesFor(order.paletteGroups, block.heading)
      ),
    })
  );
  return {
    name: unordered.name,
    color: unordered.color,
    dicebot: unordered.dicebot,
    sections,
    commands: paletteTextOf(blocks),
  };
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
