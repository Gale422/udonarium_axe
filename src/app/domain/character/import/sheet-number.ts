/**
 * シートの数の形の見分け。
 *
 * 外のサイトのシートの値の文字が、10 進の数か整数かを見る。値は書き換えない。
 * サイトの項目名は持たない。
 */

/** 10 進の数の書き方（符号と小数を含む）。「1e+20」のような書き方は、数として読まない */
const DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;

/** 整数の書き方。小数点の後ろは 0 だけ */
const INTEGER = /^[+-]?(?:\d+(?:\.0*)?|\.0+)$/;

/**
 * 文字が 10 進の数かを見る。前後の空白を除いて数の形かを見て、値は書き換えない。
 *
 * @param value 見る文字
 * @returns 10 進の数なら true
 */
export function isDecimalNumber(value: string): boolean {
  return DECIMAL.test(value.trim());
}

/**
 * 文字が整数かを見る。前後の空白を除いて端数のない 10 進の数の形かを見て、値は書き換えない。
 *
 * @param value 見る文字
 * @returns 整数なら true
 */
export function isIntegerNumber(value: string): boolean {
  // 数にすると `1.0000000000000000001` のような値の端数が消えて整数と見誤るため、文字の形で見る
  return INTEGER.test(value.trim());
}
