// シートの数の形の見分けの単体テスト。
// 文字が 10 進の数か整数かを見る処理を確かめる。
import { isDecimalNumber, isIntegerNumber } from '@axe/domain/character/import/sheet-number';

describe('10 進の数の見分け（共通の仕様書「シートの取り込みの仕様書」）', () => {
  it.each<{ expected: boolean; params: [string] }>([
    { expected: true, params: ['5'] },
    { expected: true, params: ['-3'] },
    { expected: true, params: ['+2'] },
    { expected: true, params: ['12.50'] },
  ])('文字 $params が 10 進の数かは $expected（代表的な値）', ({ expected, params }) => {
    const actual = isDecimalNumber(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ expected: boolean; params: [string] }>([
    { expected: true, params: ['.5'] },
    { expected: true, params: ['5.'] },
    { expected: true, params: [' 7 '] },
  ])('文字 $params が 10 進の数かは $expected（境界値）', ({ expected, params }) => {
    const actual = isDecimalNumber(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ expected: boolean; params: [string] }>([{ expected: true, params: ['0'] }])(
    '文字 $params が 10 進の数かは $expected（特殊ケース）',
    ({ expected, params }) => {
      const actual = isDecimalNumber(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<{ expected: boolean; params: [string] }>([
    { expected: true, params: ['007'] },
    { expected: true, params: ['\n8\t'] },
  ])('文字 $params が 10 進の数かは $expected（間違えやすいケース）', ({ expected, params }) => {
    const actual = isDecimalNumber(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ expected: boolean; params: [string] }>([
    // 「数字を 1 つ以上含む」を空の文字で破る
    { expected: false, params: [''] },
    // 「数字を 1 つ以上含む」を符号だけの文字で破る
    { expected: false, params: ['-'] },
    // 「頭に + か - を 1 つまで」を破る
    { expected: false, params: ['+-1'] },
    // 「小数点は 1 つまで」を破る
    { expected: false, params: ['1.2.3'] },
    // 「残りは数字と小数点だけ」を数の間の空白で破る
    { expected: false, params: ['1 2'] },
    // 「残りは数字と小数点だけ」を指数の書き方で破る
    { expected: false, params: ['1e3'] },
    // 「残りは数字と小数点だけ」を数字でない字で破る
    { expected: false, params: ['5点'] },
  ])('定義の外の文字 $params が 10 進の数かは $expected（エラーケース）', ({ expected, params }) => {
    const actual = isDecimalNumber(...params);
    expect(actual).toBe(expected);
  });
});

describe('整数の見分け（共通の仕様書「シートの取り込みの仕様書」）', () => {
  it.each<{ expected: boolean; params: [string] }>([
    { expected: true, params: ['-3'] },
    { expected: true, params: ['+2'] },
  ])('文字 $params が整数かは $expected（代表的な値）', ({ expected, params }) => {
    const actual = isIntegerNumber(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ expected: boolean; params: [string] }>([
    { expected: true, params: ['5.'] },
    { expected: true, params: ['.0'] },
    { expected: true, params: [' 12 '] },
  ])('文字 $params が整数かは $expected（境界値）', ({ expected, params }) => {
    const actual = isIntegerNumber(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ expected: boolean; params: [string] }>([
    { expected: true, params: ['0'] },
    { expected: true, params: ['-0'] },
  ])('文字 $params が整数かは $expected（特殊ケース）', ({ expected, params }) => {
    const actual = isIntegerNumber(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ expected: boolean; params: [string] }>([{ expected: true, params: ['5.00'] }])(
    '文字 $params が整数かは $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = isIntegerNumber(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<{ expected: boolean; params: [string] }>([
    // 「表す値に端数がない」を破る
    { expected: false, params: ['1.5'] },
    // 「表す値に端数がない」を数にすると消えるほど小さい端数で破る
    { expected: false, params: ['1.0000000000000000001'] },
    // 「10 進の数」を破る
    { expected: false, params: ['1e3'] },
  ])('定義の外の文字 $params が整数かは $expected（エラーケース）', ({ expected, params }) => {
    const actual = isIntegerNumber(...params);
    expect(actual).toBe(expected);
  });
});
