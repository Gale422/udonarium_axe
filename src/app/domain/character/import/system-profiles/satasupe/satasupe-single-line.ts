/**
 * サタスペの 1 行の値。
 *
 * 値の改行を半角の空白にした値を作る。どのサイトも知らない。
 */

/**
 * 値を 1 行の値にする。改行（CRLF と CR と LF）を 1 つずつ半角の空白にし、ほかの文字は変えない。
 *
 * @param value 取り込む値
 * @returns 改行のない値
 */
export function satasupeSingleLineOf(value: string): string {
  return value.replace(/\r\n|[\r\n]/g, ' ');
}
