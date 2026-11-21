/**
 * 移動のマス数の端数の扱いと、端数の扱いでマス数を整数にすることのテスト。
 */
import {
  asMoveCellRounding,
  DEFAULT_MOVE_CELL_ROUNDING,
  MOVE_CELL_ROUNDINGS,
  roundedCells,
} from '@axe/domain/tabletop/move/move-cell-rounding';

describe('マスで数える移動のマス数', () => {
  describe('端数の扱いの一覧', () => {
    it('切り捨て、切り上げ、四捨五入の 3 つだけを、この順に持つ', () => {
      expect(MOVE_CELL_ROUNDINGS).toEqual(['floor', 'ceil', 'round']);
    });

    it('決めていないときは、切り捨て', () => {
      expect(DEFAULT_MOVE_CELL_ROUNDING).toBe('floor');
    });
  });

  describe('端数の扱いの読み方', () => {
    it.each(MOVE_CELL_ROUNDINGS)('一覧にある %s は、そのまま読む', (rounding) => {
      expect(asMoveCellRounding(rounding)).toBe(rounding);
    });

    it.each([[''], ['up'], ['Ceil'], [' ceil'], [1], [null], [undefined]])(
      '一覧にない %j は、切り捨てとして読む',
      (held) => {
        expect(asMoveCellRounding(held)).toBe('floor');
      }
    );
  });

  describe('端数の扱いで整数にする', () => {
    // [場合, マス数, 切り捨て, 切り上げ, 四捨五入]
    it.each([
      ['整数の境目のすぐ下', 1.9999, 1, 2, 2],
      ['整数の境目ちょうど', 2, 2, 2, 2],
      ['整数の境目のすぐ上', 2.0001, 2, 3, 2],
      ['端数 0.5 の境目のすぐ下', 2.4999, 2, 3, 2],
      ['端数 0.5 の境目のさらにすぐ下', 2.49999, 2, 3, 2],
      ['端数 0.5 の境目ちょうど', 2.5, 2, 3, 3],
      ['端数 0.5 の境目のすぐ上', 2.5001, 2, 3, 3],
      ['0 マスちょうど', 0, 0, 0, 0],
      ['0 マスのすぐ上', 0.0001, 0, 1, 0],
      ['2 進の誤差で整数の少し下になった値（0.3 ÷ 0.1）', 0.3 / 0.1, 3, 3, 3],
      ['2 進の誤差で整数の少し上になった値（0.1 × 3 ÷ 0.1）', (0.1 * 3) / 0.1, 3, 3, 3],
      ['2 進の誤差で 0.5 の少し下になった値（0.15 ÷ 0.1）', 0.15 / 0.1, 1, 2, 2],
    ])('%s（%d マス）を、切り捨てで %d、切り上げで %d、四捨五入で %d にする', (_, cells, floor, ceil, round) => {
      expect(roundedCells(cells, 'floor')).toBe(floor);
      expect(roundedCells(cells, 'ceil')).toBe(ceil);
      expect(roundedCells(cells, 'round')).toBe(round);
    });

    it.each(MOVE_CELL_ROUNDINGS)('0 未満のマス数は、%s でも 0 にする', (rounding) => {
      expect(roundedCells(-0.5, rounding)).toBe(0);
      expect(roundedCells(-2, rounding)).toBe(0);
    });
  });
});
