/**
 * 文字のつなぎ方。
 *
 * 文字の並びのうち、空でないものだけを区切りでつなぐ。どのゲームも、どのサイトも知らない。
 */

/**
 * 空でない文字だけを、区切りでつなぐ。
 *
 * @param parts 文字の並び。空の文字は省く
 * @param separator 区切り
 * @returns つないだ文字。全部省いたなら空
 */
export function joinFilled(parts: readonly string[], separator: string): string {
  return parts.filter((part) => part !== '').join(separator);
}
