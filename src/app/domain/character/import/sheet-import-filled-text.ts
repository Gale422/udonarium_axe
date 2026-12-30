/** 空の値を省いてつないだ文 */

/**
 * 空でない値だけを、区切りでつなぐ。
 * @param values つなぐ順の値
 * @param separator 区切り
 * @returns つないだ文。値がどれも空なら空の文字
 */
export function filledTextOf(values: readonly string[], separator: string): string {
  return values.filter((value) => value !== '').join(separator);
}

/**
 * 値の前と後ろに文字を付ける。
 * @param before 前に付ける文字
 * @param value 値
 * @param after 後ろに付ける文字
 * @returns 文字を付けた値。空の値は空のまま
 */
export function enclosed(before: string, value: string, after = ''): string {
  return value === '' ? '' : `${before}${value}${after}`;
}

/**
 * 値を `[名前:値]` の形にする。
 * @param name 名前
 * @param value 値
 * @returns `[名前:値]`。空の値は空のまま
 */
export function labeled(name: string, value: string): string {
  return enclosed(`[${name}:`, value, ']');
}
