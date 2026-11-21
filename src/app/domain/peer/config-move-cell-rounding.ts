/**
 * 部屋が持つ、移動のマス数の端数の扱い。部屋の設定の物の属性として読み書きする。
 */
import { Config } from '@axe/domain/peer/config';
import {
  asMoveCellRounding,
  DEFAULT_MOVE_CELL_ROUNDING,
  MoveCellRounding,
} from '@axe/domain/tabletop/move/move-cell-rounding';

/** 移動のマス数の端数の扱いを持つ属性の名前 */
export const MOVE_CELL_ROUNDING_ATTRIBUTE = '_moveCellsRoundedBy';

/**
 * 部屋の設定の物から、移動のマス数の端数の扱いを読む。
 *
 * @param config 部屋の設定の物。ないときは null
 * @returns 部屋の設定の物が持つ端数の扱い。部屋の設定の物がないとき、持っていないとき、一覧にない値を持つときは、
 *   決めていないときの端数の扱い
 */
export function moveCellRoundingOf(config: Config | null): MoveCellRounding {
  return asMoveCellRounding(config?.getAttribute(MOVE_CELL_ROUNDING_ATTRIBUTE));
}

/**
 * 部屋の設定の物に、移動のマス数の端数の扱いを書く。決めていないときの端数の扱いを書くときは、属性を消す。
 *
 * @param config 部屋の設定の物
 * @param rounding 端数の扱い
 */
export function writeMoveCellRounding(config: Config, rounding: MoveCellRounding): void {
  if (rounding === DEFAULT_MOVE_CELL_ROUNDING) config.removeAttribute(MOVE_CELL_ROUNDING_ATTRIBUTE);
  else config.setAttribute(MOVE_CELL_ROUNDING_ATTRIBUTE, rounding);
}
