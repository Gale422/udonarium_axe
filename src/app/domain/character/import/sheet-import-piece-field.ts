/**
 * 項目の作り方。
 *
 * 項目の名前と種別と設定と初期値と取り込む値から取り込んだコマの項目を作る。値の入れ所ごとに、
 * 取り込む値が空の値なら初期値を入れ、そうでなければ書かれたまま入れる。どのゲームもどのサイトも知らない。
 */
import type {
  PieceCalcField,
  PieceCalcSettings,
  PieceFieldSettings,
  PieceResourceField,
  PieceResourceValues,
  PieceSingleValueField,
} from '@axe/domain/character/import/sheet-import-piece-contents';
import { isDecimalNumber } from '@axe/domain/character/import/sheet-number';

/** 項目の作り方に渡す設定と初期値 */
export interface PieceFieldOptions<Initial> {
  /** 項目の設定。ないときは空の設定 */
  readonly settings?: PieceFieldSettings;
  /** 初期値。ないときと入れ所が欠けたときは空の文字 */
  readonly initial?: Initial;
}

/**
 * テキストの項目を作る。値が空の文字なら初期値を入れ、そうでなければ値を書かれたまま入れる。
 *
 * @param name 項目の名前
 * @param value 取り込む値
 * @param options 項目の設定と初期値
 * @returns テキストの項目
 */
export function textPieceFieldOf(
  name: string,
  value: string,
  options?: PieceFieldOptions<string>
): PieceSingleValueField {
  return singleValueFieldOf('text', name, value, options, isEmptyText);
}

/**
 * 長文の項目を作る。値が空の文字なら初期値を入れ、そうでなければ値を書かれたまま入れる。
 *
 * @param name 項目の名前
 * @param value 取り込む値
 * @param options 項目の設定と初期値
 * @returns 長文の項目
 */
export function notePieceFieldOf(
  name: string,
  value: string,
  options?: PieceFieldOptions<string>
): PieceSingleValueField {
  return singleValueFieldOf('note', name, value, options, isEmptyText);
}

/**
 * 数値の項目を作る。値が 10 進の数でなければ初期値を入れ、10 進の数なら値を書かれたまま入れる。
 *
 * @param name 項目の名前
 * @param value 取り込む値
 * @param options 項目の設定と初期値
 * @returns 数値の項目
 */
export function numberPieceFieldOf(
  name: string,
  value: string,
  options?: PieceFieldOptions<string>
): PieceSingleValueField {
  return singleValueFieldOf('number', name, value, options, isEmptyNumber);
}

/**
 * リソースの項目を作る。現在値と最大値のそれぞれで、値が 10 進の数でなければその入れ所の初期値を入れ、
 * 10 進の数なら書かれたまま入れる。
 *
 * @param name 項目の名前
 * @param value 取り込む現在値と最大値
 * @param options 項目の設定と入れ所ごとの初期値
 * @returns リソースの項目
 */
export function resourcePieceFieldOf(
  name: string,
  value: PieceResourceValues,
  options?: PieceFieldOptions<Partial<PieceResourceValues>>
): PieceResourceField {
  const initial: PieceResourceValues = { current: options?.initial?.current ?? '', max: options?.initial?.max ?? '' };
  return {
    kind: 'resource',
    name,
    settings: options?.settings ?? {},
    initial,
    value: {
      current: slotValueOf(value.current, initial.current, isEmptyNumber),
      max: slotValueOf(value.max, initial.max, isEmptyNumber),
    },
  };
}

/**
 * 計算の項目を作る。計算式を含む設定を持ち、値と初期値は持たない。
 *
 * @param name 項目の名前
 * @param settings 計算式を含む項目の設定
 * @returns 計算の項目
 */
export function calcPieceFieldOf(name: string, settings: PieceCalcSettings): PieceCalcField {
  return { kind: 'calc', name, settings };
}

/**
 * 値を 1 つ持つ項目を作る。値の入れ所の値は、渡した空の値の見方で決める。
 *
 * @param kind 項目の種別
 * @param name 項目の名前
 * @param value 取り込む値
 * @param options 項目の設定と初期値
 * @param isEmpty 取り込む値が空の値かの見方
 * @returns 値を 1 つ持つ項目
 */
function singleValueFieldOf(
  kind: PieceSingleValueField['kind'],
  name: string,
  value: string,
  options: PieceFieldOptions<string> | undefined,
  isEmpty: (value: string) => boolean
): PieceSingleValueField {
  const initial = options?.initial ?? '';
  return { kind, name, settings: options?.settings ?? {}, initial, value: slotValueOf(value, initial, isEmpty) };
}

/**
 * 値の入れ所 1 つに入れる値を決める。取り込む値が空の値なら初期値を、そうでなければ取り込む値を書かれたまま返す。
 *
 * @param value 取り込む値
 * @param initial その入れ所の初期値
 * @param isEmpty 取り込む値が空の値かの見方
 * @returns 入れ所に入れる値
 */
function slotValueOf(value: string, initial: string, isEmpty: (value: string) => boolean): string {
  return isEmpty(value) ? initial : value;
}

/**
 * 文字の値が空の値かを見る。空の文字だけを空の値とする。
 *
 * @param value 取り込む値
 * @returns 空の文字なら true
 */
function isEmptyText(value: string): boolean {
  return value === '';
}

/**
 * 数の値が空の値かを見る。10 進の数でない値を空の値とする。
 *
 * @param value 取り込む値
 * @returns 10 進の数でなければ true
 */
function isEmptyNumber(value: string): boolean {
  return !isDecimalNumber(value);
}
