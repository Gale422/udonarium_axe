/** 移動力に長さを足し引きする移動の種類のテスト */
import { cellsByKind, lengthByKind, parseMoveKinds } from '@axe/domain/tabletop/move/move-kind';

describe('移動の種類の足し引きの仕様書「移動力の足し引き」', () => {
  it.each([
    ['全力移動:+5:', 5, 1, 10],
    ['全力移動:-2:', 5, 1, 3],
    ['全力移動:+2.5:', 5, 1, 7.5],
    ['全力移動:+0:', 5, 1, 5],
    // 1 マスが 5m なら、5m は 1 マス
    ['全力移動:+5:', 2, 5, 3],
    // 引いた結果は、0 より小さくならない
    ['全力移動:-5:', 5, 1, 0],
    ['全力移動:-6:', 5, 1, 0],
    // 上限は、足し引きした後の距離に当てる
    ['全力移動:+5:9', 5, 1, 9],
    ['全力移動:+5:11', 5, 1, 10],
    // 符号のない数は倍率
    ['全力移動:5:', 5, 1, 25],
  ])('「%s」は、移動力 %d マス、1 マス %d m で、%d マス進める', (written, walk, metresPerCell, expected) => {
    expect(lengthByKind(parseMoveKinds(written)[0], walk, metresPerCell)).toBe(expected);
  });

  it('足し引きした後の端数は、部屋の端数の扱いのとおりにする', () => {
    const [kind] = parseMoveKinds('全力移動:+5:');

    expect(cellsByKind(kind, 3, 2, 'down')).toBe(5);
    expect(cellsByKind(kind, 3, 2, 'up')).toBe(6);
  });

  it('数として読めない書き方の種類は、読めない倍率の種類と同じく、並ばない', () => {
    expect(parseMoveKinds('全力移動:+5m:,倍の移動:2m:,通常:1:').map(({ name }) => name)).toEqual(['通常']);
  });
});
