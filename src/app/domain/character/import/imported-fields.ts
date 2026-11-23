/**
 * 中間の形の項目の作り方。
 *
 * どのゲームも知らない、数・文字・長文・リソース・計算の項目を、取り込みの中間の形で作る。
 * 項目の設定を渡したときだけ、設定を付ける。表で見せる見出しと、項目までの見出しの道も作る。
 */
import { ImportedField, ImportedGroup, ImportedSection } from '@axe/domain/character/import/imported-character';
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
 * 計算の項目を作る。項目の値は空にし、広げた欄の種類に計算の式を置く。
 *
 * @param label 項目の名前
 * @param formula 計算の欄の式
 * @param settings 項目の設定。ないときは付けない
 * @returns 計算の項目
 */
export function calcFieldOf(label: string, formula: string, settings?: ImportedFieldSettings): ImportedField {
  return withSettings({ label, value: '', kind: 'number', extendedType: { kind: 'calc', formula } }, settings);
}

/**
 * リソースの項目を作る。数値の項目に、広げた欄の種類としてリソースの最大値を足す。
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
  return withSettings(
    { label, value: current ?? '', kind: 'number', extendedType: { kind: 'resource', max } },
    settings
  );
}

/**
 * 表で見せる見出しを作る。中の見出しが表の行になり、その項目が表の列になる。
 *
 * @param label 見出しの名前
 * @param groups 行（中の見出し）
 * @returns 表で見せる設定を付けた見出し
 */
export function tableSectionOf(label: string, groups: ImportedGroup[]): ImportedSection {
  return { label, settings: { table: true }, groups };
}

/**
 * 項目までの、見出しの道を作る。
 *
 * @param section 見出しの名前
 * @param group 中の見出しの名前
 * @param field 項目の名前
 * @returns 外側の見出しから項目までの名前の並び
 */
export function fieldPathOf(section: string, group: string, field: string): readonly string[] {
  return [section, group, field];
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
