/** 項目の作り方。値が空なら初期値を入れ、そうでなければ書かれたまま入れる。数値とリソースでは、10 進の数でない値も空とみなす */
import { isDecimalNumber } from '@axe/domain/character/import/decimal-number';
import type {
  PieceCalcField,
  PieceFieldSettings,
  PieceResourceField,
  PieceValueField,
} from '@axe/domain/character/import/sheet-import-piece-contents';

/**
 * テキストの項目を作る。
 * @param name 項目の名前
 * @param value 値
 * @param initial 初期値
 * @returns テキストの項目
 */
export function textField(name: string, value: string, initial = ''): PieceValueField {
  return { kind: 'text', name, value: value === '' ? initial : value };
}

/**
 * 長文の項目を作る。
 * @param name 項目の名前
 * @param value 値
 * @returns 長文の項目
 */
export function noteField(name: string, value: string): PieceValueField {
  return { kind: 'note', name, value };
}

/**
 * 数値の項目を作る。
 * @param name 項目の名前
 * @param value 値
 * @param settings 項目の設定
 * @param initial 初期値
 * @returns 数値の項目
 */
export function numberField(name: string, value: string, settings?: PieceFieldSettings, initial = ''): PieceValueField {
  return { kind: 'number', name, value: isDecimalNumber(value) ? value : initial, settings };
}

/**
 * リソースの項目を作る。
 * @param name 項目の名前
 * @param current 現在値
 * @param max 最大値
 * @param settings 項目の設定
 * @returns リソースの項目
 */
export function resourceField(
  name: string,
  current: string,
  max: string,
  settings?: PieceFieldSettings
): PieceResourceField {
  const decimalOf = (value: string) => (isDecimalNumber(value) ? value : '');
  return { kind: 'resource', name, current: decimalOf(current), max: decimalOf(max), settings };
}

/**
 * 計算の項目を作る。
 * @param name 項目の名前
 * @param formula 計算式
 * @returns 計算の項目
 */
export function calcField(name: string, formula: string): PieceCalcField {
  return { kind: 'calc', name, formula };
}
