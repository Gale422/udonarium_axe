/**
 * 中間の形の項目の作り方。
 *
 * どのゲームも知らない、数・文字・長文・リソースの項目を、取り込みの中間の形で作る。
 * 項目の設定を渡したときだけ、設定を付ける。
 */
import { ImportedField } from '@axe/domain/character/import/imported-character';
import { ImportedFieldSettings } from '@axe/domain/character/import/imported-character-extension';

/**
 * 数値の項目を作る。
 *
 * @param label 項目の名前
 * @param value 値。null なら空
 * @param settings 項目の設定。ないときは付けない
 * @returns 数値の項目
 */
export function numberFieldOf(label: string, value: number | null, settings?: ImportedFieldSettings): ImportedField {
  return withSettings({ label, value: value ?? '', kind: 'number' }, settings);
}

/**
 * テキストの項目を作る。
 *
 * @param label 項目の名前
 * @param text 文字
 * @param settings 項目の設定。ないときは付けない
 * @returns テキストの項目
 */
export function textFieldOf(label: string, text: string, settings?: ImportedFieldSettings): ImportedField {
  return withSettings({ label, value: text, kind: 'text' }, settings);
}

/**
 * 長文の項目を作る。
 *
 * @param label 項目の名前
 * @param text 文字
 * @param settings 項目の設定。ないときは付けない
 * @returns 長文の項目
 */
export function noteFieldOf(label: string, text: string, settings?: ImportedFieldSettings): ImportedField {
  return withSettings({ label, value: text, kind: 'note' }, settings);
}

/**
 * リソースの項目を作る。数値の項目に、リソースの最大値を足す。
 *
 * @param label 項目の名前
 * @param current 現在値。null なら空
 * @param max 最大値。null なら空
 * @param settings 項目の設定。ないときは付けない
 * @returns リソースの項目
 */
export function resourceFieldOf(
  label: string,
  current: number | null,
  max: number | null,
  settings?: ImportedFieldSettings
): ImportedField {
  return withSettings({ label, value: current ?? '', kind: 'number', resource: { max } }, settings);
}

/**
 * 項目に設定を付ける。設定がないときは、設定の項目そのものを作らない。
 *
 * @param field 項目
 * @param settings 項目の設定
 * @returns 設定を付けた項目。設定がないときは、渡した項目
 */
function withSettings(field: ImportedField, settings: ImportedFieldSettings | undefined): ImportedField {
  return settings ? { ...field, settings } : field;
}
