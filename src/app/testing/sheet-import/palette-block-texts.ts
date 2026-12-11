/**
 * パレットの文の読み分け。
 *
 * パレットの文から、見出しの名前を取り出し、見出しのかたまりの見出しの名前ごとの行と文に分ける。
 * 見出しの行は、アプリのパレットと同じ見分け方で見分ける。
 */
import { PaletteRow, paletteRowsOf } from '@axe/domain/chat/palette-rows';

/**
 * パレットの行が見出しの行なら、その見出しの名前を出す。
 *
 * @param row パレットの行
 * @returns 見出しの名前（前後の空白を除く）。見出しの行でなければ undefined
 */
function headingNameOf(row: PaletteRow): string | undefined {
  return row.kind === 'heading' ? row.headingName?.trim() : undefined;
}

/**
 * パレットの文から、見出しの名前を、上から取り出す。
 *
 * @param commands パレットの文
 * @returns 見出しの名前（前後の空白を除く）
 */
export function paletteHeadingsOf(commands: string): string[] {
  return paletteRowsOf(commands.split('\n')).flatMap((row) => headingNameOf(row) ?? []);
}

/**
 * パレットの文を、見出しのかたまりの見出しの行で区切り、見出しの名前ごとの行にする。
 * かたまりの中の行（中の見出しの行も含む）は、パレットの文の全体で読み分けたまま、その順に残す。
 *
 * @param commands パレットの文
 * @param blockHeadings 見出しのかたまりの見出しの名前
 * @returns 見出しの名前から、その見出しの下の行への対応。最初の見出しより前の行は、空の名前に入れる
 */
export function blockRowsOf(commands: string, blockHeadings: readonly string[]): Record<string, PaletteRow[]> {
  const blocks = new Map<string, PaletteRow[]>();
  let current: PaletteRow[] = [];
  blocks.set('', current);
  for (const row of paletteRowsOf(commands.split('\n'))) {
    const heading = headingNameOf(row);
    if (heading !== undefined && blockHeadings.includes(heading)) {
      current = [];
      blocks.set(heading, current);
    } else {
      current.push(row);
    }
  }
  return Object.fromEntries([...blocks].filter(([heading, rows]) => heading !== '' || rows.length > 0));
}

/**
 * パレットの文を、見出しのかたまりの見出しの行で区切り、見出しの名前ごとの文にする。
 * かたまりの中の行（中の見出しの行も含む）は、そのまま、その順に残し、かたまりの後ろの空の行は除く。
 *
 * @param commands パレットの文
 * @param blockHeadings 見出しのかたまりの見出しの名前
 * @returns 見出しの名前から、その見出しの下の文への対応。最初の見出しより前の行は、空の名前に入れる
 */
export function blockTextsOf(commands: string, blockHeadings: readonly string[]): Record<string, string> {
  return Object.fromEntries(
    Object.entries(blockRowsOf(commands, blockHeadings)).map(([heading, rows]) => [
      heading,
      rows
        .map((row) => row.text)
        .join('\n')
        .replace(/\n+$/, ''),
    ])
  );
}
