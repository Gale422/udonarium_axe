// キャラクター保管所の記録の単体テスト。
// 項目名で、文字と数を取り出す処理と、表を行の並びとして読む処理を確かめる。
import { CharasheetRecord, isNamedTableRow } from '@axe/domain/character/import/charasheet-record';

describe('キャラクター保管所の記録（仕様書「キャラクター保管所の値の読み方」「キャラクター保管所のコマの名前と色の読み方」）', () => {
  it.each([
    ['架空の冒険者', '架空の冒険者'],
    [' 前後に空白 ', ' 前後に空白 '],
    ['容姿\r\n経歴', '容姿\r\n経歴'],
    [1234567, '1234567'],
    ['', ''],
    [undefined, ''],
    [['配列'], ''],
  ])('値 %j を、書かれたままの文字 %j として取り出す', (value, expected) => {
    expect(new CharasheetRecord({ key: value }).text('key')).toBe(expected);
  });

  it.each([
    ['7.5', 7.5],
    [8, 8],
    ['-1', -1],
    ['', null],
    ['３', null],
    [undefined, null],
  ])('値 %j を、シートの値の読み方で数 %j として取り出す', (value, expected) => {
    expect(new CharasheetRecord({ key: value }).number('key')).toBe(expected);
  });

  it.each([
    ['項目がない', undefined, true],
    ['null', null, true],
    ['空の文字', '', true],
    ['空白', ' ', false],
    ['数として読めない字', '３', false],
    ['0', '0', false],
    ['数の 0', 0, false],
  ])('値がないか: %s は %s', (_, value, expected) => {
    expect(new CharasheetRecord({ key: value }).isMissing('key')).toBe(expected);
  });

  it.each([
    ['番号（数）', 1234567, 'https://charasheet.vampire-blood.net/1234567'],
    ['番号（文字）', '1234567', 'https://charasheet.vampire-blood.net/1234567'],
    ['番号が空', '', ''],
    ['番号がない', undefined, ''],
  ])('表示画面のアドレス: シートの%sなら %j', (_, dataId, expected) => {
    expect(new CharasheetRecord({ data_id: dataId }).viewUrl()).toBe(expected);
  });

  it.each([
    ['キャラクター名がある', { pc_name: '架空の冒険者', data_title: '架空の題名' }, '架空の冒険者'],
    ['キャラクター名が空', { pc_name: '', data_title: '架空の題名' }, '架空の題名'],
    ['キャラクター名がない', { data_title: '架空の題名' }, '架空の題名'],
    ['キャラクター名が空白だけ', { pc_name: ' ', data_title: '架空の題名' }, ' '],
    ['どちらもない', {}, ''],
  ])('表示画面が見出しに出す名前: %s なら %j', (_, raw, expected) => {
    expect(new CharasheetRecord(raw).displayedName()).toBe(expected);
  });
});

describe('キャラクター保管所の表の行（仕様書「キャラクター保管所の値の読み方」「神我狩の表の行の読み方」）', () => {
  /** 名前の列のほかに、行の数と違う長さの列を持つ表 */
  const record = new CharasheetRecord({
    item_name: ['薬草', '', ' ', '縄'],
    item_memo: ['回復する', '続きの文', '', '', 'はみ出した値'],
  });

  it('行の数は名前の列の長さで、各行は、列の名前から、その行の値を書かれたまま返す', () => {
    const rows = record.tableRows('item');
    expect(rows.map((row) => [row('name'), row('memo')])).toEqual([
      ['薬草', '回復する'],
      ['', '続きの文'],
      [' ', ''],
      ['縄', ''],
    ]);
  });

  it('ない列の値は空', () => {
    expect(record.tableRows('item').map((row) => row('price'))).toEqual(['', '', '', '']);
  });

  it('数の値は文字にし、配列でない列の値は空', () => {
    const rows = new CharasheetRecord({ item_name: ['剣', 3], item_num: [2, ''], item_memo: '回復する' }).tableRows(
      'item'
    );
    expect(rows.map((row) => [row('name'), row('num'), row('memo')])).toEqual([
      ['剣', '2', ''],
      ['3', '', ''],
    ]);
  });

  it('名前のある行は、名前の列の値が空の文字でない行だけ（空白だけの名前の行は残る）', () => {
    expect(record.namedTableRows('item').map((row) => row('name'))).toEqual(['薬草', ' ', '縄']);
  });

  it.each([
    ['名前の列がない', {}],
    ['名前の列が配列でない', { item_name: '薬草', item_memo: ['回復する'] }],
  ])('%s表は、行がない', (_, raw) => {
    expect(new CharasheetRecord(raw).tableRows('item')).toEqual([]);
  });

  it.each([
    ['名前のある行', '薬草', true],
    ['空白だけの名前の行', ' ', true],
    ['名前が空の行', '', false],
  ])('%s（名前 %j）が、名前のある行か: %s', (_, name, expected) => {
    expect(isNamedTableRow((column) => (column === 'name' ? name : ''))).toBe(expected);
  });
});
