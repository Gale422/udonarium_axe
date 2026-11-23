/**
 * パレットのかたまりの組み方。
 *
 * 見出しのかたまり（見出しと行の並び）を、空の行で区切ってパレットの文にする。比べる相手の 2 組（`?` と `{目標値}`）ごとの、
 * 見出しの名前、比べる値、式に書く相手の値を持つ。ゲームのルール、振り方、比べ方の記号は持たない。
 */
import { paletteHeadingLine, TARGET_NUMBER } from '@axe/domain/character/import/axe-notation';

/** パレットの見出しのかたまり。見出しの行の下に行を並べる。空の行は、かたまりの中の区切り */
export interface PaletteBlock {
  readonly heading: string;
  readonly lines: readonly string[];
}

/**
 * 判定で比べる相手。比べる値が `?` なら、結果の数を見て使う人が決め、`{目標値}` なら、送るときに、
 * チャットから取った目標値に置き換わる。
 */
export interface Comparison {
  /** 見出しの題の後ろに付ける文字 */
  readonly headingSuffix: string;
  /** 判定で比べる値 */
  readonly value: string;
  /** 式の中に書く、相手の値。空なら、使う人が書き足す */
  readonly amount: string;
}

/** 比べる値を `?` にする相手 */
export const ASK_COMPARISON: Comparison = { headingSuffix: '', value: '?', amount: '' };

/** 比べる値を `{目標値}` にする相手 */
export const TARGET_NUMBER_COMPARISON: Comparison = {
  headingSuffix: '（目標値）',
  value: TARGET_NUMBER,
  amount: TARGET_NUMBER,
};

/**
 * 見出しのかたまりを並べて、パレットの文にする。かたまりごとに、見出しの行の下に行を並べ、かたまりの間を空の行で区切る。
 *
 * @param blocks 見出しのかたまり（並べる順）
 * @returns パレットの文
 */
export function paletteTextOf(blocks: readonly PaletteBlock[]): string {
  return blocks.map((block) => [paletteHeadingLine(block.heading), ...block.lines].join('\n')).join('\n\n');
}

/**
 * 比べる値を `?` にした見出しのかたまりと、`{目標値}` にした見出しのかたまりを、この順に作る。
 * 見出しは、題の後ろに、比べる相手ごとの文字を付けたもの。
 *
 * @param title 見出しの題
 * @param linesOf 比べる相手から、かたまりの行を作る関数
 * @returns 2 つの見出しのかたまり
 */
export function comparedBlocksOf(
  title: string,
  linesOf: (comparison: Comparison) => readonly string[]
): PaletteBlock[] {
  // 2 つの見出しの行を交互に並べず、かたまりに分けるのは、使わないほうを見出しごと消せるようにするため
  return [ASK_COMPARISON, TARGET_NUMBER_COMPARISON].map((comparison) => ({
    heading: `${title}${comparison.headingSuffix}`,
    lines: linesOf(comparison),
  }));
}
