/**
 * ダメージの式。
 *
 * シートの武器のダメージの文字を、パレットの計算の行（`C(…)`）の式にする。
 * 全角を半角にし、破壊力の語を破壊力の項目の参照にし、符号で始まらなければ頭に `+` を付ける。
 * 欄の見た目とサイトの項目名は持たない。
 */
import { toHalfWidth } from '@axe/core/util/string-util';
import { referenceTo } from '@axe/domain/character/import/axe-notation';
import { SATASUPE_POWER_NAMES } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-catalog';
import { SATASUPE_ABILITY_FIELD_NAMES } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-reference-names';

/** ダメージの文字の中で探す、破壊力のルールの名前 */
const DESTROY_POWER_NAME = SATASUPE_POWER_NAMES.destroy;

/** 破壊力の語を囲む、対になる括弧（半角にした後の文字） */
export const DAMAGE_BRACKET_PAIRS: readonly (readonly [string, string])[] = [
  ['〔', '〕'],
  ['【', '】'],
  ['〈', '〉'],
  ['《', '》'],
  ['≪', '≫'],
  ['「', '」'],
  ['『', '』'],
  ['(', ')'],
  ['[', ']'],
  ['{', '}'],
];

/**
 * 破壊力の語を探す形。対になる括弧で囲んだ語を先に、囲まない語を最後に並べ、左から 1 回で選び分ける。
 * 置き換えた後の文字は読み直さないので、置き換えた参照の中の語は、もう一度置き換わらない。
 */
const DESTROY_POWER_WORD = new RegExp(
  [
    ...DAMAGE_BRACKET_PAIRS.map(([open, close]) => escapeForPattern(`${open}${DESTROY_POWER_NAME}${close}`)),
    escapeForPattern(DESTROY_POWER_NAME),
  ].join('|'),
  'g'
);

/** 破壊力の項目の参照 */
const DESTROY_POWER_REFERENCE = referenceTo(SATASUPE_ABILITY_FIELD_NAMES.destroy);

/** 式の頭に来てよい符号 */
const SIGN = /^[+-]/;

/**
 * シートのダメージの文字を、計算の行の式にする。
 *
 * 1. 前後の空白を除き、全角の英数字と記号を半角にする。空になれば、式も空
 * 2. 破壊力の語を、破壊力の参照にする。語のすぐ前後が対になる括弧なら、括弧ごと置き換える
 * 3. `+` か `-` で始まらなければ、頭に `+` を付ける
 *
 * @param damage シートのダメージの文字（書かれたまま）
 * @returns 計算の行の、括弧の中の式。ダメージが前後の空白を除いて空なら空
 */
export function damageFormulaOf(damage: string): string {
  const trimmed = damage.trim();
  if (trimmed === '') return '';
  // 全角で書かれた括弧と符号も、半角のものと同じに見分けるため、先に半角にする
  const formula = toHalfWidth(trimmed).replace(DESTROY_POWER_WORD, DESTROY_POWER_REFERENCE);
  // 使う人が `C(` の後に成功度を書き足して足せるように、符号で始める
  return SIGN.test(formula) ? formula : `+${formula}`;
}

/**
 * 文字を、正規表現の中で書かれたままの文字として読まれる形にする。
 *
 * @param text 文字
 * @returns 正規表現の記号を逃がした文字
 */
function escapeForPattern(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
