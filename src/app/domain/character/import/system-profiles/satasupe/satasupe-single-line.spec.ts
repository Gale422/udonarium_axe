// サタスペの 1 行の値の単体テスト。
// 値の改行を 1 つずつ半角の空白にし、ほかの文字は変えない処理を確かめる。
import { satasupeSingleLineOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-single-line';

/** 1 行の値の組。期待値と、1 行の値にする関数へ渡す引数の並び */
interface SingleLineCase {
  readonly expected: string;
  readonly params: Parameters<typeof satasupeSingleLineOf>;
}

describe('サタスペの 1 行の値（サタスペの仕様書「名称の改行と番号」「命中判定の行」）', () => {
  it.each<SingleLineCase>([
    { expected: '試しの 銃 改 型', params: ['試しの\n銃\r\n改\r型'] },
    { expected: '試しの銃', params: ['試しの銃'] },
  ])('値 $params の 1 行の値は $expected（代表的な値）', ({ expected, params }) => {
    const actual = satasupeSingleLineOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<SingleLineCase>([
    { expected: ' ', params: ['\n'] },
    { expected: ' ', params: ['\r\n'] },
    { expected: ' ', params: ['\r'] },
    { expected: '', params: [''] },
  ])('値 $params の 1 行の値は $expected（境界値）', ({ expected, params }) => {
    const actual = satasupeSingleLineOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<SingleLineCase>([
    { expected: 'a  b', params: ['a\n\nb'] },
    { expected: 'a  b', params: ['a\r\n\r\nb'] },
    { expected: '  ', params: ['\n\r'] },
  ])('値 $params の 1 行の値は $expected（間違えやすいケース）', ({ expected, params }) => {
    const actual = satasupeSingleLineOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<SingleLineCase>([
    // 「改行（CRLF と CR と LF）」を破る（タブ）
    { expected: '試しの\t銃', params: ['試しの\t銃'] },
  ])('定義の外の値 $params の 1 行の値は $expected（エラーケース）', ({ expected, params }) => {
    const actual = satasupeSingleLineOf(...params);
    expect(actual).toBe(expected);
  });
});
