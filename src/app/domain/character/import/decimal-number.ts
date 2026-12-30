/** 10 進の数の書き方の見分け */

const DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;

/**
 * 前後の空白を除くと 10 進の数（符号と小数を含む）の形かを見る。
 * @param value 見る文字
 * @returns 10 進の数の形なら true
 */
export function isDecimalNumber(value: string): boolean {
  return DECIMAL.test(value.trim());
}

/**
 * 前後の空白を除くと、端数のない 10 進の数の形かを見る。
 * @param value 見る文字
 * @returns 端数のない 10 進の数の形なら true
 */
export function isIntegerNumber(value: string): boolean {
  return isDecimalNumber(value) && Number.isInteger(Number(value));
}
