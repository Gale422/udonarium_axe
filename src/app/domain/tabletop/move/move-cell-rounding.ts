/**
 * 移動のマス数の端数の扱い。移動をマスで数えるとき、整数にならないマス数を、切り捨て・切り上げ・四捨五入のどれで
 * 整数にするかの決まりと、その決まりでマス数を整数にすること。
 */

/** 移動のマス数の端数の扱いの一覧。切り捨て、切り上げ、四捨五入の順 */
export const MOVE_CELL_ROUNDINGS = ['floor', 'ceil', 'round'] as const;

/** 移動のマス数の端数の扱い */
export type MoveCellRounding = (typeof MOVE_CELL_ROUNDINGS)[number];

/** 端数の扱いを決めていないときの端数の扱い */
export const DEFAULT_MOVE_CELL_ROUNDING: MoveCellRounding = 'floor';

/**
 * 値を、移動のマス数の端数の扱いとして読む。
 *
 * @param held 読む値。どんな値でもよい
 * @returns 端数の扱いの一覧にある値なら、その値。それ以外は、決めていないときの端数の扱い
 */
export function asMoveCellRounding(held: unknown): MoveCellRounding {
  return MOVE_CELL_ROUNDINGS.find((rounding) => rounding === held) ?? DEFAULT_MOVE_CELL_ROUNDING;
}

/**
 * 整数にする前に取る余裕。2 進の小数で表せない長さを割ると、境目（切り捨てと切り上げでは整数、四捨五入では 0.5）
 * ちょうどのはずのマス数が、わずかに上か下にずれるため。
 */
const ROUNDING_ALLOWANCE = 1e-9;

/**
 * 端数の扱いごとの、余裕を取ってから整数にする式。境目のわずかに下へずれた値を境目に戻すため、切り捨てと四捨五入では
 * 余裕を足す。境目のわずかに上へずれた値を境目に戻すため、切り上げでは余裕を引く
 */
const ROUNDERS: Record<MoveCellRounding, (cells: number) => number> = {
  floor: (cells) => Math.floor(cells + ROUNDING_ALLOWANCE),
  ceil: (cells) => Math.ceil(cells - ROUNDING_ALLOWANCE),
  round: (cells) => Math.round(cells + ROUNDING_ALLOWANCE),
};

/**
 * マス数を、端数の扱いで整数にする。四捨五入では、端数が 0.5 なら切り上げる。
 *
 * @param cells マス数。有限の数を受け取る。数でない値（NaN）を渡すと数でない値を、無限大を渡すと無限大を返す
 * @param rounding 端数の扱い
 * @returns 0 以上の整数のマス数。整数にして 0 未満になるマス数は 0
 */
export function roundedCells(cells: number, rounding: MoveCellRounding): number {
  return Math.max(0, ROUNDERS[rounding](cells));
}
