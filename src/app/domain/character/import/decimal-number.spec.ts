import { isDecimalNumber, isIntegerNumber } from '@axe/domain/character/import/decimal-number';

describe('数の見分け（仕様書「シートの取り込みの仕様書」）', () => {
  it.each([
    ['0', true, true],
    ['-3', true, true],
    ['+2', true, true],
    [' 7 ', true, true],
    ['5.', true, true],
    ['.5', true, false],
    ['12.50', true, false],
    ['', false, false],
    ['-', false, false],
    ['1.2.3', false, false],
    ['1e3', false, false],
    ['5点', false, false],
  ])('%j が 10 進の数かは %s、整数かは %s', (value, decimal, integer) => {
    expect([isDecimalNumber(value), isIntegerNumber(value)]).toEqual([decimal, integer]);
  });
});
