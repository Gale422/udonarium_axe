// サイトの記録の共通の形の単体テスト。
// データの値をシートの値の文字にする読み方を確かめる。
import { sheetValueOf } from '@axe/domain/character/import/sheet-import-site-record';

describe('シートの値の読み方（共通の仕様書「シートの取り込みの仕様書」）', () => {
  it.each<{ expected: string; params: [unknown] }>([
    { expected: '12', params: [12] },
    { expected: '-3.5', params: [-3.5] },
  ])('値 $params のシートの値は「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = sheetValueOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ expected: string; params: [unknown] }>([{ expected: '', params: [''] }])(
    '値 $params のシートの値は「$expected」（境界値）',
    ({ expected, params }) => {
      const actual = sheetValueOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<{ expected: string; params: [unknown] }>([
    { expected: '0', params: [0] },
    { expected: '', params: [undefined] },
  ])('値 $params のシートの値は「$expected」（特殊ケース）', ({ expected, params }) => {
    const actual = sheetValueOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ expected: string; params: [unknown] }>([{ expected: ' a ', params: [' a '] }])(
    '値 $params のシートの値は「$expected」（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = sheetValueOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<{ expected: string; params: [unknown] }>([
    // 「数は有限の数」を破る
    { expected: '', params: [Number.POSITIVE_INFINITY] },
    // 「文字か数かない値」を破る
    { expected: '', params: [{}] },
  ])('定義の外の値 $params のシートの値は「$expected」（エラーケース）', ({ expected, params }) => {
    const actual = sheetValueOf(...params);
    expect(actual).toBe(expected);
  });
});
