/**
 * 値を並べた文。
 *
 * 空でない値だけを、値に付けた名前と区切りと一緒に並べた文を作る。文は行の並びで行は値の並び。
 * 値を並べた文はほかの文の 1 つの値にできる。どのゲームもどのサイトも知らない。
 */

/** 値を並べた文の 1 つの値。前に付ける名前と後ろに付ける区切りを持てる */
export interface FilledTextValue {
  /** 値。値を並べた文も 1 つの値にできる */
  readonly value: string | FilledText;
  /** 前に付ける名前。ないときは付けない */
  readonly label?: string;
  /** 後ろに付ける区切り。ないときは付けない */
  readonly suffix?: string;
}

/** 値を並べた文の 1 行。名前も区切りも付けない値は文字のまま書ける */
export interface FilledTextLine {
  readonly values: readonly (string | FilledTextValue)[];
  /** 残った値の間に置く区切り。ないときは置かない */
  readonly separator?: string;
}

/** 値を並べた文。行の並び */
export type FilledText = readonly FilledTextLine[];

/**
 * 値を並べた文を文字にする。空の文字の値は名前と区切りごと省き、残った値の間にだけ行の区切りを置き、
 * 残る値のない行は作らず、行を改行でつなぐ。値が値を並べた文なら、先に文字にしてから 1 つの値として扱う。
 *
 * @param text 値を並べた文
 * @returns 文字にした文。残る値がなければ空の文字
 */
export function filledTextOf(text: FilledText): string {
  return text
    .map(lineTextOf)
    .filter((line) => line !== '')
    .join('\n');
}

/**
 * 値を並べた文の 1 行を文字にする。空でない値を行の区切りでつなぐ。
 *
 * @param line 値を並べた文の 1 行
 * @returns 文字にした行。残る値がなければ空の文字
 */
function lineTextOf(line: FilledTextLine): string {
  return line.values
    .map(valueTextOf)
    .filter((value) => value !== '')
    .join(line.separator ?? '');
}

/**
 * 値を並べた文の 1 つの値を文字にする。値が値を並べた文なら先に文字にし、文字にした値が空の文字なら
 * 名前も区切りも付けずに空の文字にし、そうでなければ前に名前を後ろに区切りを付ける。
 *
 * @param value 値を並べた文の 1 つの値
 * @returns 文字にした値
 */
function valueTextOf(value: string | FilledTextValue): string {
  if (typeof value === 'string') return value;
  const text = typeof value.value === 'string' ? value.value : filledTextOf(value.value);
  return text === '' ? '' : `${value.label ?? ''}${text}${value.suffix ?? ''}`;
}
