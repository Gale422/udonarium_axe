/** パレットの見出しと、見出しから作るパレットの文 */
import { TARGET_NUMBER } from '@axe/domain/character/import/axe-notation';

/** パレットの小見出し */
interface PaletteSubheading {
  readonly name: string;
  readonly lines: readonly string[];
}

/** パレットの見出し。行の下に小見出しを並べる */
export interface PaletteHeading extends PaletteSubheading {
  readonly subheadings?: readonly PaletteSubheading[];
}

/**
 * 見出しを並べてパレットの文にする。見出しの間と小見出しの間は、空の行で区切る。
 * @param headings 並べる順の見出し
 * @returns パレットの文
 */
export function paletteTextOf(headings: readonly PaletteHeading[]): string {
  return headings
    .map(({ name, lines, subheadings = [] }) => {
      const subheadingTexts = subheadings.map((subheading) => [`■${subheading.name}`, ...subheading.lines].join('\n'));
      return [`◆${name}`, ...lines, ...(subheadings.length > 0 ? [subheadingTexts.join('\n\n')] : [])].join('\n');
    })
    .join('\n\n');
}

/**
 * 目標値を使う人が決める見出し「名前」と、チャットから取る見出し「名前（目標値）」を作る。
 * @param name 見出しの名前
 * @param linesOf 比べる値と、式に書く目標の値（使う人が書き足すときは空）から、見出しの行を作る関数
 * @returns 2 つの見出し
 */
export function headingsPerTargetOf(
  name: string,
  linesOf: (compared: string, amount: string) => readonly string[]
): PaletteHeading[] {
  return [
    { name, lines: linesOf('?', '') },
    { name: `${name}（目標値）`, lines: linesOf(TARGET_NUMBER, TARGET_NUMBER) },
  ];
}
