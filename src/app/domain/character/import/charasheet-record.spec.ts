// 保管所の記録の単体テスト。
// キャラクター保管所のデータから、項目の名前でシートの値を取り出し、列ごとの配列の表を行を飛ばさずに取り出し、
// システムの印と、シートの番号から作る表示画面のアドレスと、名前と発言の色を読み、取り出す値を読み替える処理を確かめる。
import { CharasheetRecord } from '@axe/domain/character/import/charasheet-record';

/** キャラクター保管所の表示画面のアドレスの、シートの番号より前の部分 */
const VIEW_URL_BASE = 'https://charasheet.vampire-blood.net/';

/** 読み替えを確かめる架空のデータ。所持品の表の 2 行目の名前は空の文字 */
const CONVERTED_SOURCE = {
  game: 'ara2',
  data_id: 1234567,
  pc_name: '架空の冒険者',
  item_name: ['試しの薬草', ''],
};

/** データと項目の名前を渡す組。名前と期待値と、記録にするデータと項目の名前 */
type DataItemCase = {
  name: string;
  expected: string;
  params: readonly [raw: unknown, key: string];
};

/** 表を取り出す組。名前と、行ごとの列の値と、記録にするデータと表の項目の名前の頭と読む列の名前 */
type TableCase = {
  name: string;
  expected: string[][];
  params: readonly [raw: unknown, prefix: string, columns: readonly string[]];
};

/** データを渡す組。名前と期待値と、記録にするデータ */
type DataCase = {
  name: string;
  expected: string;
  params: readonly [raw: unknown];
};

/** 読み替えた記録の値の組。名前と期待値と、値の取り出し方 */
type ConversionCase = {
  name: string;
  expected: unknown;
  params: readonly [valueOf: () => unknown];
};

/**
 * 値を < と > で囲む読み替え。かけた回数だけ囲みが重なる。
 *
 * @param value シートの値
 * @returns 囲んだ値
 */
const wrap = (value: string): string => `<${value}>`;

/**
 * データを記録にして表を行の記録の並びとして取り出し、行ごとに列の値を読む。
 *
 * @param raw 記録にするデータ
 * @param prefix 表の項目の名前の頭
 * @param columns 読む列の名前
 * @returns 行ごとの列の値（表の順）
 */
const cellsOf = (raw: unknown, prefix: string, columns: readonly string[]): string[][] =>
  new CharasheetRecord(raw).rows(prefix).map((row) => columns.map((column) => row.text(column)));

/**
 * データを記録にしてシステムの印を読む。
 *
 * @param raw 記録にするデータ
 * @returns システムの印
 */
const gameOf = (raw: unknown): string => new CharasheetRecord(raw).game();

/**
 * データを記録にして表示画面のアドレスを読む。
 *
 * @param raw 記録にするデータ
 * @returns 表示画面のアドレス
 */
const sheetUrlOf = (raw: unknown): string => new CharasheetRecord(raw).sheetUrl();

/**
 * データを記録にして名前のシートの値を読む。
 *
 * @param raw 記録にするデータ
 * @returns 名前のシートの値
 */
const nameOf = (raw: unknown): string => new CharasheetRecord(raw).name();

describe('保管所の記録（神我狩の仕様書「取り込むシート」「基本の項目」、アリアンロッド2E の仕様書「取り込むシート」「基本の項目」）', () => {
  const converted = new CharasheetRecord(CONVERTED_SOURCE).convertedBy(wrap);

  it.each<DataItemCase>([
    { name: '値が文字「架空の冒険者」の項目', expected: '架空の冒険者', params: [{ item: '架空の冒険者' }, 'item'] },
    { name: '値が数 1234567 の項目', expected: '1234567', params: [{ item: 1234567 }, 'item'] },
  ])('$name から取り出す値は「$expected」（代表的な値）', ({ expected, params: [raw, key] }) => {
    const actual = new CharasheetRecord(raw).text(key);
    expect(actual).toBe(expected);
  });

  it.each<DataItemCase>([
    { name: '値が空の文字の項目', expected: '', params: [{ item: '' }, 'item'] },
    { name: 'ない項目', expected: '', params: [{ other: '試しの値' }, 'item'] },
  ])('$name から取り出す値は「$expected」（境界値）', ({ expected, params: [raw, key] }) => {
    const actual = new CharasheetRecord(raw).text(key);
    expect(actual).toBe(expected);
  });

  it.each<DataItemCase>([
    { name: '値が前後に空白のある文字の項目', expected: ' 前後に空白 ', params: [{ item: ' 前後に空白 ' }, 'item'] },
    { name: '値が CRLF の改行のある文字の項目', expected: '容姿\r\n経歴', params: [{ item: '容姿\r\n経歴' }, 'item'] },
  ])('$name の値は、書かれたままの「$expected」（間違えやすいケース）', ({ expected, params: [raw, key] }) => {
    const actual = new CharasheetRecord(raw).text(key);
    expect(actual).toBe(expected);
  });

  it.each<DataItemCase>([
    // 「値は文字か有限の数」を破る（配列の値）
    { name: '値が配列の項目', expected: '', params: [{ item: ['配列'] }, 'item'] },
    // 「データは配列でないオブジェクト」を破る（配列のデータで、項目の名前 0 は要素に当たる）
    { name: '配列のデータの項目 0', expected: '', params: [['試しの値'], '0'] },
    // 「データは配列でないオブジェクト」を破る（オブジェクトでないデータ）
    { name: 'null のデータの項目 item', expected: '', params: [null, 'item'] },
  ])('$name から取り出す値は「$expected」（エラーケース）', ({ expected, params: [raw, key] }) => {
    const actual = new CharasheetRecord(raw).text(key);
    expect(actual).toBe(expected);
  });

  it.each<TableCase>([
    {
      name: '名前と効果の列の 2 行の表',
      expected: [
        ['試しの薬草', '回復する'],
        ['試しの縄', '結ぶ'],
      ],
      params: [{ item_name: ['試しの薬草', '試しの縄'], item_memo: ['回復する', '結ぶ'] }, 'item', ['name', 'memo']],
    },
  ])('$name から取り出した行ごとの列の値は $expected（代表的な値）', ({ expected, params }) => {
    const actual = cellsOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<TableCase>([
    {
      name: '効果の列が名前の列より長い表',
      expected: [['試しの薬草', '回復する']],
      params: [{ item_name: ['試しの薬草'], item_memo: ['回復する', 'はみ出した値'] }, 'item', ['name', 'memo']],
    },
    {
      name: '効果の列が名前の列より短い表',
      expected: [
        ['試しの薬草', '回復する'],
        ['試しの縄', ''],
      ],
      params: [{ item_name: ['試しの薬草', '試しの縄'], item_memo: ['回復する'] }, 'item', ['name', 'memo']],
    },
    {
      name: '名前の列が空の配列の表',
      expected: [],
      params: [{ item_name: [], item_memo: ['回復する'] }, 'item', ['name', 'memo']],
    },
  ])('$name から取り出した行ごとの列の値は、名前の列の長さの行の $expected（境界値）', ({ expected, params }) => {
    const actual = cellsOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<TableCase>([
    {
      name: '値が数の欄のある表',
      expected: [
        ['試しの剣', '2'],
        ['3', ''],
      ],
      params: [{ item_name: ['試しの剣', 3], item_num: [2, ''] }, 'item', ['name', 'num']],
    },
    {
      name: '価格の列のない表の、名前と価格の列',
      expected: [['試しの薬草', '']],
      params: [{ item_name: ['試しの薬草'] }, 'item', ['name', 'price']],
    },
  ])('$name から取り出した行ごとの列の値は $expected（特殊ケース）', ({ expected, params }) => {
    const actual = cellsOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<TableCase>([
    {
      name: '名前が空の文字の行と、空白だけの行のある表',
      expected: [
        ['試しの薬草', '回復する'],
        ['', '続きの文'],
        [' ', ''],
        ['試しの縄', ''],
      ],
      params: [
        { item_name: ['試しの薬草', '', ' ', '試しの縄'], item_memo: ['回復する', '続きの文', '', ''] },
        'item',
        ['name', 'memo'],
      ],
    },
  ])(
    '$name から取り出した行ごとの列の値は、どの行も飛ばさずに $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = cellsOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<TableCase>([
    // 「名前の列は配列」を破る（ない名前の列）
    {
      name: '名前の列のない表',
      expected: [],
      params: [{ item_memo: ['回復する'] }, 'item', ['name', 'memo']],
    },
    // 「名前の列は配列」を破る（配列でない名前の列）
    {
      name: '名前の列が文字の表',
      expected: [],
      params: [{ item_name: '試しの薬草', item_memo: ['回復する'] }, 'item', ['name', 'memo']],
    },
    // 「列は配列」を破る（配列でない効果の列）
    {
      name: '効果の列が文字の表',
      expected: [
        ['試しの薬草', ''],
        ['試しの縄', ''],
      ],
      params: [{ item_name: ['試しの薬草', '試しの縄'], item_memo: '回復する' }, 'item', ['name', 'memo']],
    },
    // 「データは配列でないオブジェクト」を破る（オブジェクトでないデータ）
    {
      name: 'null のデータの表',
      expected: [],
      params: [null, 'item', ['name']],
    },
  ])('$name から取り出した行ごとの列の値は $expected（エラーケース）', ({ expected, params }) => {
    const actual = cellsOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<DataCase>([
    { name: 'システムの印が ara2 のデータ', expected: 'ara2', params: [{ game: 'ara2' }] },
    { name: 'システムの印が kmgkr のデータ', expected: 'kmgkr', params: [{ game: 'kmgkr' }] },
  ])('$name のシステムの印は「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = gameOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DataCase>([{ name: 'システムの印の項目のないデータ', expected: '', params: [{ pc_name: '架空の冒険者' }] }])(
    '$name のシステムの印は「$expected」（境界値）',
    ({ expected, params }) => {
      const actual = gameOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<DataCase>([
    { name: 'システムの印が前後に空白のある ara2 のデータ', expected: ' ara2 ', params: [{ game: ' ara2 ' }] },
    { name: 'システムの印が大文字の ARA2 のデータ', expected: 'ARA2', params: [{ game: 'ARA2' }] },
  ])('$name のシステムの印は、書かれたままの「$expected」（間違えやすいケース）', ({ expected, params }) => {
    const actual = gameOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DataCase>([
    { name: 'シートの番号が数 1234567 のデータ', expected: `${VIEW_URL_BASE}1234567`, params: [{ data_id: 1234567 }] },
    {
      name: 'シートの番号が文字「7654321」のデータ',
      expected: `${VIEW_URL_BASE}7654321`,
      params: [{ data_id: '7654321' }],
    },
  ])('$name の表示画面のアドレスは「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = sheetUrlOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DataCase>([
    { name: 'シートの番号が空の文字のデータ', expected: '', params: [{ data_id: '' }] },
    { name: 'シートの番号の項目のないデータ', expected: '', params: [{ pc_name: '架空の冒険者' }] },
  ])('$name の表示画面のアドレスは「$expected」（境界値）', ({ expected, params }) => {
    const actual = sheetUrlOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DataCase>([{ name: 'シートの番号が数 0 のデータ', expected: `${VIEW_URL_BASE}0`, params: [{ data_id: 0 }] }])(
    '$name の表示画面のアドレスは「$expected」（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = sheetUrlOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<DataCase>([
    // 「シートの番号は文字か有限の数」を破る（配列の値）
    { name: 'シートの番号が配列のデータ', expected: '', params: [{ data_id: ['1234567'] }] },
  ])('$name の表示画面のアドレスは「$expected」（エラーケース）', ({ expected, params }) => {
    const actual = sheetUrlOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DataCase>([
    {
      name: 'キャラクター名と題名のあるデータ',
      expected: '架空の冒険者',
      params: [{ pc_name: '架空の冒険者', data_title: '架空の題名' }],
    },
  ])('$name の名前は「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = nameOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DataCase>([
    {
      name: 'キャラクター名が空の文字で、題名のあるデータ',
      expected: '',
      params: [{ pc_name: '', data_title: '架空の題名' }],
    },
    { name: 'キャラクター名の項目がなく、題名のあるデータ', expected: '', params: [{ data_title: '架空の題名' }] },
  ])('$name の名前は、題名に替えずに「$expected」（境界値）', ({ expected, params }) => {
    const actual = nameOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DataCase>([
    { name: 'キャラクター名が空白だけのデータ', expected: ' ', params: [{ pc_name: ' ', data_title: '架空の題名' }] },
  ])('$name の名前は、書かれたままの「$expected」（間違えやすいケース）', ({ expected, params }) => {
    const actual = nameOf(...params);
    expect(actual).toBe(expected);
  });

  it('発言の色は、キャラクター保管所のデータに元がないので、色らしい項目があっても、読み替えた記録でも、空の文字', () => {
    const colored = new CharasheetRecord({ color: '#336699', pc_name: '架空の冒険者' });
    expect(colored.color()).toBe('');
    expect(colored.convertedBy(wrap).color()).toBe('');
  });

  it.each<ConversionCase>([
    { name: '値', expected: '<架空の冒険者>', params: [() => converted.text('pc_name')] },
    { name: 'ない項目の値', expected: '<>', params: [() => converted.text('missing')] },
    {
      name: '行の記録の値',
      expected: ['<試しの薬草>', '<>'],
      params: [() => converted.rows('item').map((row) => row.text('name'))],
    },
    { name: 'システムの印', expected: '<ara2>', params: [() => converted.game()] },
    { name: '表示画面のアドレスの全体', expected: `<${VIEW_URL_BASE}1234567>`, params: [() => converted.sheetUrl()] },
    {
      name: 'シートの番号のない記録の表示画面のアドレス',
      expected: '<>',
      params: [() => new CharasheetRecord({}).convertedBy(wrap).sheetUrl()],
    },
    { name: '名前', expected: '<架空の冒険者>', params: [() => converted.name()] },
  ])('読み替えた記録は、$name に読み替えを 1 回だけかけて $expected にする（代表的な値）', ({ expected, params }) => {
    const [valueOf] = params;
    const actual = valueOf();
    expect(actual).toEqual(expected);
  });

  it('読み替えた記録をまた読み替えると、前の読み替えを重ねずに、新しい読み替えだけをかける', () => {
    const twice = converted.convertedBy((value) => `[${value}]`);
    expect(twice.text('pc_name')).toBe('[架空の冒険者]');
    expect(twice.game()).toBe('[ara2]');
    expect(twice.sheetUrl()).toBe(`[${VIEW_URL_BASE}1234567]`);
    expect(twice.rows('item')[0].text('name')).toBe('[試しの薬草]');
  });

  it('読み替えた記録を作っても、元の記録の値は読み替えない', () => {
    const original = new CharasheetRecord(CONVERTED_SOURCE);
    original.convertedBy(wrap);
    expect(original.text('pc_name')).toBe('架空の冒険者');
    expect(original.sheetUrl()).toBe(`${VIEW_URL_BASE}1234567`);
  });
});
