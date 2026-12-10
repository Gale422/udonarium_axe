/**
 * サタスペのダメージの式。
 *
 * まとめた武器のダメージの「破壊力」を破壊力の参照に置き換え、符号で始まらなければ頭に `+` を付ける。
 * 〔〕で囲んだ「〔破壊力〕」は〔〕ごと置き換える。サイトの項目名は持たない。
 */
import { referenceTo } from '@axe/domain/character/import/axe-notation';
import { SATASUPE_POWER_NAMES } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-catalog';
import { SATASUPE_ABILITY_FIELD_NAMES } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-reference-names';

/** ダメージの文字の中で探す、破壊力のルールの名前 */
const DESTROY_POWER_NAME = SATASUPE_POWER_NAMES.destroy;

/**
 * 破壊力の語を探す形。〔〕で囲んだ語を先に、囲まない語を後に並べ、左から 1 回で選び分ける。
 * 置き換えた後の文字は読み直さないので、置き換えた参照の中の語は、もう一度置き換わらない。
 */
const DESTROY_POWER_WORD = new RegExp(`〔${DESTROY_POWER_NAME}〕|${DESTROY_POWER_NAME}`, 'g');

/** 破壊力の項目の参照 */
const DESTROY_POWER_REFERENCE = referenceTo(SATASUPE_ABILITY_FIELD_NAMES.destroy);

/** 式の頭に来てよい符号 */
const SIGN = /^[+-]/;

/**
 * ダメージを計算の行の式にする。左から 1 回で「〔破壊力〕」か「破壊力」を破壊力の参照に置き換え、
 * 置き換えた後の値が `+` でも `-` でも始まらなければ頭に `+` を付ける。
 *
 * @param damage ダメージの取り込む値
 * @returns 計算の行の括弧の中の式。ダメージが空の文字なら空の文字
 */
export function damageFormulaOf(damage: string): string {
  if (damage === '') return '';
  const formula = damage.replace(DESTROY_POWER_WORD, DESTROY_POWER_REFERENCE);
  // 使う人が `C(` の後に成功度を書き足して足せるように、符号で始める
  return SIGN.test(formula) ? formula : `+${formula}`;
}
