import { NumberedItemRecord } from '@axe/domain/character/import/numbered-item-record';

/**
 * 値を囲む括弧を 1 つ外す。
 * @param value 値
 * @returns 括弧を外した値
 */
const unwrap = (value: string) => value.replace(/^（(.*)）$/, '$1');

describe('項目の名前と値の組だけを並べたデータ（設計書「ゆとシートのデータ」）', () => {
  it.each([
    [{ item: '（（Ａ））' }, '(A)'],
    [{ other: '（Ａ）' }, ''],
    [null, ''],
  ])('データ %j の項目の値は、文字を 1 回だけ戻してから半角にした %j', (raw, expected) => {
    expect(new NumberedItemRecord(raw, unwrap).text('item')).toBe(expected);
  });

  it('表は、1 番から行の数まで、値のない行も飛ばさずに取り出す。行の中の表も同じ', () => {
    const record = new NumberedItemRecord(
      {
        rowNum: '（３）',
        row1Name: '（Ａ）',
        row1CellNum: '2',
        row1Cell1: 'a',
        row1Cell2: 'b',
        row3Name: 'C',
        row4Name: 'D',
      },
      unwrap
    );
    const rows = record.rows('row').map((row) => [row.text('Name'), row.rows('Cell').map((cell) => cell.text(''))]);
    expect(rows).toEqual([
      ['A', ['a', 'b']],
      ['', []],
      ['C', []],
    ]);
  });

  it.each([
    [{ rowNum: '0', rowsNum: '2' }, 0],
    [{ rowNum: '', rowsNum: '2' }, 2],
    [{ rowsNum: 2 }, 2],
    [{}, 0],
  ])('行の数を rowNum と rowsNum の順に見ると、データ %j の行は %i つ', (raw, expected) => {
    expect(new NumberedItemRecord(raw, unwrap).rows('row', ['rowNum', 'rowsNum'])).toHaveLength(expected);
  });
});
