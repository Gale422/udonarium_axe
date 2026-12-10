// ゆとシートの記録の単体テスト。
// ゆとシートのデータから、項目名でシートの値を取り出して HTML の書き方を戻し、番号の付いた項目の表の行と、
// 名前と発言の色とシートのアドレスのシートの値を読み、取り出す値を全部読み替えた記録を作る処理を確かめる。
import { toHalfWidth } from '@axe/core/util/string-util';
import { YtsheetRecord } from '@axe/domain/character/import/ytsheet-record';

/** 架空のシートのアドレス */
const SHEET_URL = 'https://yutorize.work/ytsheet/ar2e/?id=test0001';

/** HTML の書き方の `&amp;` を含む、架空のシートのアドレス */
const SHEET_URL_WITH_AMP = 'https://yutorize.work/ytsheet/ar2e/?id=test0001&amp;mode=json';

/** 表の行の数の項目名（見る順） */
const COUNT_ITEMS = ['skillNum', 'skillsNum'] as const;

/** 3 行分のスキルの名前を持ち、行の数の項目を持たないデータ */
const THREE_SKILL_ROWS = { skill1Name: '試しの技A', skill2Name: '試しの技B', skill3Name: '試しの技C' };

/** 項目 `item` の値を渡す組。名前と期待値と、項目 `item` の値 */
type ValueCase = { name: string; expected: string; params: readonly [value: unknown] };

/** データと項目名を渡す組。名前と期待値と、記録にするデータと項目名 */
type DataItemCase = { name: string; expected: string; params: readonly [raw: unknown, item: string] };

/** 項目名を渡す組。期待値と、項目名 */
type ItemCase = { expected: string; params: readonly [item: string] };

/** 行の数の項目を渡す組。名前と期待値（取り出した行の数）と、3 行分のスキルの名前に足す行の数の項目 */
type CountCase = { name: string; expected: number; params: readonly [countItems: Readonly<Record<string, unknown>>] };

/** データを渡す組。名前と期待値と、記録にするデータ */
type DataCase = { name: string; expected: string; params: readonly [raw: unknown] };

/**
 * 値を < と > で囲む読み替え。かけた回数だけ囲みが重なる。
 *
 * @param value シートの値
 * @returns 囲んだ値
 */
const wrap = (value: string): string => `<${value}>`;

/**
 * 項目 `item` だけを持つデータの記録から、項目 `item` のシートの値を取り出す。
 *
 * @param value 項目 `item` の値
 * @returns シートの値
 */
const itemTextOf = (value: unknown): string => new YtsheetRecord({ item: value }).text('item');

/**
 * 3 行分のスキルの名前に行の数の項目を足したデータの記録から、頭 `skill` の表を行の数の項目 `skillNum` と
 * `skillsNum` で取り出し、取り出した行の数を数える。
 *
 * @param countItems 足す行の数の項目
 * @returns 取り出した行の数
 */
const rowCountOf = (countItems: Readonly<Record<string, unknown>>): number =>
  new YtsheetRecord({ ...THREE_SKILL_ROWS, ...countItems }).rows('skill', COUNT_ITEMS).length;

/**
 * 記録から、頭 `skill` の表を行の数の項目 `skillNum` と `skillsNum` で取り出し、行の名前（列 `Name`）を並べる。
 *
 * @param record ゆとシートの記録
 * @returns 行の名前（番号の順）
 */
const rowNamesOf = (record: YtsheetRecord): string[] =>
  record.rows('skill', COUNT_ITEMS).map((row) => row.text('Name'));

describe('ゆとシートの記録のシートの値（共通の仕様書「シートの取り込みの仕様書」）', () => {
  it.each<ValueCase>([
    { name: '文字「架空の冒険者」', expected: '架空の冒険者', params: ['架空の冒険者'] },
    { name: '数 8', expected: '8', params: [8] },
    {
      name: 'HTML の書き方の「&amp;」と改行の書き方と「&quot;」と「&lt;」「&gt;」を含む文字',
      expected: 'A & B\n"引用" <強>',
      params: ['A &amp; B&lt;br&gt;&quot;引用&quot; &lt;強&gt;'],
    },
  ])('値が$name の項目のシートの値は「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = itemTextOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<ValueCase>([
    { name: '空の文字', expected: '', params: [''] },
    { name: '数 0', expected: '0', params: [0] },
  ])('値が$name の項目のシートの値は「$expected」（境界値）', ({ expected, params }) => {
    const actual = itemTextOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<ValueCase>([
    { name: '数 -3.5', expected: '-3.5', params: [-3.5] },
    { name: '大文字の改行の書き方を含む文字', expected: 'A\nB', params: ['A&lt;BR&gt;B'] },
    { name: '番号の書き方を含む文字', expected: '30', params: ['&#51;0'] },
    {
      name: 'ゆとシートのリンクの書き方を含む文字',
      expected: '[[架空のギルド>https://example.com/guild]]',
      params: ['[[架空のギルド&gt;https://example.com/guild]]'],
    },
    { name: 'ゆとシートのタグの書き方を含む文字', expected: '[仲間#abc123]の仲間', params: ['[仲間#abc123]の仲間'] },
    {
      name: 'ルビと《》を含む文字',
      expected: '我が|魔剣《まけん》と《ヒール》',
      params: ['我が|魔剣《まけん》と《ヒール》'],
    },
    {
      name: 'ゆとシートの表の書き方と改行の書き方を含む文字',
      expected: '|@[1]|試しの道具|道具|《テストスキル》|\n続き',
      params: ['|@[1]|試しの道具|道具|《テストスキル》|&lt;br&gt;続き'],
    },
  ])('値が$name の項目のシートの値は「$expected」（特殊ケース）', ({ expected, params }) => {
    const actual = itemTextOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<ValueCase>([
    { name: '前後に半角の空白のある文字', expected: ' 試しの値 ', params: [' 試しの値 '] },
    { name: '全角の数字', expected: '１２', params: ['１２'] },
    { name: '改行を含む文字', expected: '1行目\n2行目', params: ['1行目\n2行目'] },
    { name: '全角の空白', expected: '　', params: ['　'] },
    { name: '前後に半角の空白とタブと改行の文字のある文字', expected: ' \t名前\r\n ', params: [' \t名前\r\n '] },
    { name: '改行の書き方で始まり半角の空白で終わる文字', expected: '\n名前 ', params: ['&lt;br&gt;名前 '] },
    { name: '手で書いた改行の書き方を含む文字', expected: 'A\nB', params: ['A&amp;lt;br&amp;gt;B'] },
    { name: '手で書いた「&lt;」「&gt;」を含む文字', expected: '<強>', params: ['&amp;lt;強&amp;gt;'] },
    {
      name: '手で書いた番号の書き方と「&apos;」と HTML だけの名前の書き方を含む文字',
      expected: "★'&hearts;",
      params: ['&amp;#9733;&amp;apos;&amp;hearts;'],
    },
  ])('値が$name の項目のシートの値は「$expected」（間違えやすいケース）', ({ expected, params }) => {
    const actual = itemTextOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<ItemCase>([
    { expected: 'a&b', params: ['sheetURL'] },
    { expected: 'a&b', params: ['imageURL'] },
    { expected: 'a&b', params: ['URL'] },
    { expected: 'a&b', params: ['url'] },
    { expected: 'a&b', params: ['Url'] },
    { expected: 'a&b', params: ['URLNote'] },
  ])(
    '値が「a&amp;b」の項目 $params のシートの値は、項目名によらず HTML の書き方を戻した「$expected」（間違えやすいケース）',
    ({ expected, params: [item] }) => {
      const actual = new YtsheetRecord({ [item]: 'a&amp;b' }).text(item);
      expect(actual).toBe(expected);
    }
  );

  it.each<DataItemCase>([
    // 「値は文字か有限の数」を破る（null）
    { name: '値が null の項目', expected: '', params: [{ item: null }, 'item'] },
    // 「値は文字か有限の数」を破る（真偽値）
    { name: '値が true の項目', expected: '', params: [{ item: true }, 'item'] },
    // 「値は文字か有限の数」を破る（オブジェクト）
    { name: '値が空のオブジェクトの項目', expected: '', params: [{ item: {} }, 'item'] },
    // 「値は文字か有限の数」を破る（配列）
    { name: '値が空の配列の項目', expected: '', params: [{ item: [] }, 'item'] },
    // 「項目がある」を破る
    { name: 'ない項目', expected: '', params: [{ other: '試しの値' }, 'item'] },
    // 「項目はデータの項目」を破る（オブジェクトが元から持つ名前）
    { name: '項目名 constructor', expected: '', params: [{}, 'constructor'] },
    // 「項目はデータの項目」を破る（オブジェクトが元から持つ名前）
    { name: '項目名 toString', expected: '', params: [{}, 'toString'] },
    // 「データは配列でないオブジェクト」を破る（null）
    { name: 'null のデータの項目', expected: '', params: [null, 'item'] },
    // 「データは配列でないオブジェクト」を破る（ない値）
    { name: 'undefined のデータの項目', expected: '', params: [undefined, 'item'] },
    // 「データは配列でないオブジェクト」を破る（文字。文字の長さの名前で当てる）
    { name: '文字のデータの項目 length', expected: '', params: ['試しの文字', 'length'] },
    // 「データは配列でないオブジェクト」を破る（数）
    { name: '数のデータの項目', expected: '', params: [7, 'item'] },
    // 「データは配列でないオブジェクト」を破る（配列。要素の番号の名前で当てる）
    { name: '配列のデータの項目 0', expected: '', params: [['試しの値'], '0'] },
  ])('$name のシートの値は「$expected」（エラーケース）', ({ expected, params: [raw, item] }) => {
    const actual = new YtsheetRecord(raw).text(item);
    expect(actual).toBe(expected);
  });

  const CONVERSION_CASES: readonly (readonly [string, () => unknown, unknown])[] = [
    ['HTML の書き方を戻した値', () => new YtsheetRecord({ item: 'A&amp;B' }).convertedBy(wrap).text('item'), '<A&B>'],
    ['ない項目の値', () => new YtsheetRecord({}).convertedBy(wrap).text('item'), '<>'],
    [
      'HTML の書き方を戻した後の値（読み替えが書き足した HTML の書き方は戻さない）',
      () => new YtsheetRecord({ item: 'A&amp;B' }).convertedBy((value) => `${value}&amp;`).text('item'),
      'A&B&amp;',
    ],
  ];

  it.each(CONVERSION_CASES)('読み替えた記録は、%sに読み替えを 1 回だけかける', (_, valueOf, expected) => {
    expect(valueOf()).toEqual(expected);
  });

  it('読み替えた記録をまた読み替えると、前の読み替えを重ねずに、新しい読み替えだけをかける', () => {
    const twice = new YtsheetRecord({ item: '試しの値' }).convertedBy(wrap).convertedBy((value) => `[${value}]`);
    expect(twice.text('item')).toBe('[試しの値]');
  });

  it('読み替えた記録を作っても、元の記録の値は読み替えない', () => {
    const original = new YtsheetRecord({ item: '試しの値' });
    original.convertedBy(wrap);
    expect(original.text('item')).toBe('試しの値');
  });
});

describe('ゆとシートの記録の表（アリアンロッド2E の仕様書「スキルのセクション」「誓約のセクション」「コネクションのセクション」）', () => {
  it.each<CountCase>([{ name: 'skillNum が「2」', expected: 2, params: [{ skillNum: '2' }] }])(
    '$name のデータから取り出す行の数は $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = rowCountOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<CountCase>([
    { name: 'skillNum が「1」', expected: 1, params: [{ skillNum: '1' }] },
    { name: 'skillNum が「0」', expected: 0, params: [{ skillNum: '0' }] },
  ])('$name のデータから取り出す行の数は $expected（境界値）', ({ expected, params }) => {
    const actual = rowCountOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<CountCase>([
    { name: 'skillNum が前後に半角の空白のある「2」', expected: 2, params: [{ skillNum: ' 2 ' }] },
    { name: 'skillNum が「2.0」', expected: 2, params: [{ skillNum: '2.0' }] },
    { name: 'skillNum が「+2」', expected: 2, params: [{ skillNum: '+2' }] },
    { name: 'skillNum が「2.」', expected: 2, params: [{ skillNum: '2.' }] },
    { name: 'skillNum が数 2', expected: 2, params: [{ skillNum: 2 }] },
    { name: 'skillNum が「-1」', expected: 0, params: [{ skillNum: '-1' }] },
    { name: 'skillNum が「.0」', expected: 0, params: [{ skillNum: '.0' }] },
  ])('$name のデータから取り出す行の数は $expected（間違えやすいケース）', ({ expected, params }) => {
    const actual = rowCountOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<CountCase>([
    { name: 'skillNum が「abc」で skillsNum が「2」', expected: 2, params: [{ skillNum: 'abc', skillsNum: '2' }] },
    { name: 'skillNum がなく skillsNum が「2」', expected: 2, params: [{ skillsNum: '2' }] },
    { name: 'skillNum が「0」で skillsNum が「2」', expected: 0, params: [{ skillNum: '0', skillsNum: '2' }] },
  ])(
    '$name のデータから取り出す行の数は、最初に整数になる行の数の項目で $expected（特殊ケース）',
    ({ expected, params }) => {
      const actual = rowCountOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<CountCase>([
    // 「行の数の項目の値が整数」を破る（端数のある数）
    { name: 'skillNum が「1.5」', expected: 0, params: [{ skillNum: '1.5' }] },
    // 「行の数の項目の値が整数」を破る（数でない文字）
    { name: 'skillNum が「abc」', expected: 0, params: [{ skillNum: 'abc' }] },
    // 「行の数の項目の値が整数」を破る（指数の書き方）
    { name: 'skillNum が「1e1」', expected: 0, params: [{ skillNum: '1e1' }] },
    // 「行の数の項目の値が整数」を破る（空の文字）
    { name: 'skillNum が空の文字', expected: 0, params: [{ skillNum: '' }] },
    // 「行の数の項目の値が整数」を破る（null）
    { name: 'skillNum が null', expected: 0, params: [{ skillNum: null }] },
    // 「行の数の項目の値が整数」を破る（読み替えのない全角の数字）
    { name: 'skillNum が全角の「２」', expected: 0, params: [{ skillNum: '２' }] },
    // 「行の数の項目の値が整数」をどちらの項目も破る
    { name: 'skillNum が「abc」で skillsNum が「1.5」', expected: 0, params: [{ skillNum: 'abc', skillsNum: '1.5' }] },
    // 「行の数の項目がある」を破る
    { name: '行の数の項目がない', expected: 0, params: [{}] },
  ])('$name のデータから取り出す行の数は $expected（エラーケース）', ({ expected, params }) => {
    const actual = rowCountOf(...params);
    expect(actual).toBe(expected);
  });

  it('行は <頭><番号><列の名前> の項目を 1 から行の数まで読み、値の全部が空の行も飛ばさず、行の数より後ろの番号の項目は読まない', () => {
    const record = new YtsheetRecord({
      skillNum: '3',
      skill1Name: '試しの技A',
      skill3Name: '試しの技C',
      skill3Timing: 'メジャー',
      skill4Name: '試しの技D',
    });
    const actual = record.rows('skill', COUNT_ITEMS).map((row) => [row.text('Name'), row.text('Timing')]);
    expect(actual).toEqual([
      ['試しの技A', ''],
      ['', ''],
      ['試しの技C', 'メジャー'],
    ]);
  });

  it('行の値も、HTML の書き方を戻す', () => {
    expect(rowNamesOf(new YtsheetRecord({ skillNum: '1', skill1Name: 'A&amp;B&lt;br&gt;C' }))).toEqual(['A&B\nC']);
  });

  it('数字を半角にする読み替えの記録は、全角の「２」の行の数で 2 つの行を取り出し、行の値にも読み替えをかける', () => {
    const record = new YtsheetRecord({ skillNum: '２', skill1Name: 'Ａ', skill2Name: 'Ｂ' }).convertedBy(toHalfWidth);
    expect(rowNamesOf(record)).toEqual(['A', 'B']);
  });
});

describe('ゆとシートの記録の基本の項目（アリアンロッド2E の仕様書「基本の項目」。共通の仕様書「取り込んだコマの基本の項目」）', () => {
  it.each<DataCase>([
    {
      name: '表示名とキャラクター名のあるデータ',
      expected: '架空の冒険者(テスト)',
      params: [{ namePlate: '架空の冒険者(テスト)', characterName: '架空の冒険者' }],
    },
  ])('$name の名前は「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = new YtsheetRecord(...params).name();
    expect(actual).toBe(expected);
  });

  it.each<DataCase>([
    {
      name: '表示名が空の文字のデータ',
      expected: '架空の冒険者',
      params: [{ namePlate: '', characterName: '架空の冒険者' }],
    },
  ])('$name の名前は、キャラクター名の「$expected」（境界値）', ({ expected, params }) => {
    const actual = new YtsheetRecord(...params).name();
    expect(actual).toBe(expected);
  });

  it.each<DataCase>([
    { name: '表示名がないデータ', expected: '架空の冒険者', params: [{ characterName: '架空の冒険者' }] },
    {
      name: '表示名が半角の空白だけのデータ',
      expected: ' ',
      params: [{ namePlate: ' ', characterName: '架空の冒険者' }],
    },
    { name: '表示名に HTML の書き方があるデータ', expected: 'A&B', params: [{ namePlate: 'A&amp;B' }] },
  ])('$name の名前は「$expected」（間違えやすいケース）', ({ expected, params }) => {
    const actual = new YtsheetRecord(...params).name();
    expect(actual).toBe(expected);
  });

  it.each<DataCase>([
    // 「表示名かキャラクター名がある」を破る（表示用の名前の項目 name だけがある）
    { name: '表示名とキャラクター名がなく name があるデータ', expected: '', params: [{ name: '架空の冒険者' }] },
    // 「表示名かキャラクター名がある」を破る（項目がない）
    { name: '項目のないデータ', expected: '', params: [{}] },
  ])('$name の名前は「$expected」（エラーケース）', ({ expected, params }) => {
    const actual = new YtsheetRecord(...params).name();
    expect(actual).toBe(expected);
  });

  it.each<DataCase>([
    {
      name: '発言者色が「#336699」のデータ',
      expected: '#336699',
      params: [{ nameColor: '#336699' }],
    },
  ])('$name の発言の色は「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = new YtsheetRecord(...params).color();
    expect(actual).toBe(expected);
  });

  it.each<DataCase>([{ name: '発言者色が空の文字のデータ', expected: '', params: [{ nameColor: '' }] }])(
    '$name の発言の色は「$expected」（境界値）',
    ({ expected, params }) => {
      const actual = new YtsheetRecord(...params).color();
      expect(actual).toBe(expected);
    }
  );

  it.each<DataCase>([
    {
      name: '発言者色が「#112233,#445566」のデータ',
      expected: '#112233,#445566',
      params: [{ nameColor: '#112233,#445566' }],
    },
    { name: '発言者色が「赤」のデータ', expected: '赤', params: [{ nameColor: '赤' }] },
    {
      name: '発言者色が前後に半角の空白のある「#336699」のデータ',
      expected: ' #336699 ',
      params: [{ nameColor: ' #336699 ' }],
    },
  ])('$name の発言の色は、書かれたままの「$expected」（間違えやすいケース）', ({ expected, params }) => {
    const actual = new YtsheetRecord(...params).color();
    expect(actual).toBe(expected);
  });

  it.each<DataCase>([
    // 「発言者色の項目がある」を破る
    { name: '発言者色がないデータ', expected: '', params: [{ color: '#336699' }] },
  ])('$name の発言の色は「$expected」（エラーケース）', ({ expected, params }) => {
    const actual = new YtsheetRecord(...params).color();
    expect(actual).toBe(expected);
  });

  it.each<DataCase>([
    {
      name: '架空のシートのアドレスのデータ',
      expected: SHEET_URL,
      params: [{ sheetURL: SHEET_URL }],
    },
  ])('$name のシートのアドレスは「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = new YtsheetRecord(...params).sheetUrl();
    expect(actual).toBe(expected);
  });

  it.each<DataCase>([
    {
      name: '「&amp;」を含むシートのアドレスのデータ',
      expected: SHEET_URL_WITH_AMP,
      params: [{ sheetURL: SHEET_URL_WITH_AMP }],
    },
    {
      name: '前後に半角の空白と改行のあるシートのアドレスのデータ',
      expected: ` ${SHEET_URL}\n`,
      params: [{ sheetURL: ` ${SHEET_URL}\n` }],
    },
  ])(
    '$name のシートのアドレスは、HTML の書き方を戻さずに書かれたままの「$expected」（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = new YtsheetRecord(...params).sheetUrl();
      expect(actual).toBe(expected);
    }
  );

  it.each<DataCase>([
    // 「シートのアドレスの項目 sheetURL がある」を破る
    { name: 'シートのアドレスの項目がないデータ', expected: '', params: [{ url: SHEET_URL }] },
    // 「値は文字か有限の数」を破る
    { name: 'シートのアドレスが null のデータ', expected: '', params: [{ sheetURL: null }] },
  ])('$name のシートのアドレスは「$expected」（エラーケース）', ({ expected, params }) => {
    const actual = new YtsheetRecord(...params).sheetUrl();
    expect(actual).toBe(expected);
  });

  const converted = new YtsheetRecord({
    namePlate: '架空の冒険者(テスト)',
    characterName: '架空の冒険者',
    nameColor: '#336699',
    sheetURL: SHEET_URL_WITH_AMP,
  }).convertedBy(wrap);

  const CONVERSION_CASES: readonly (readonly [string, () => unknown, unknown])[] = [
    ['表示名のある記録の名前', () => converted.name(), '<架空の冒険者(テスト)>'],
    ['発言の色', () => converted.color(), '<#336699>'],
    ['シートのアドレス', () => converted.sheetUrl(), `<${SHEET_URL_WITH_AMP}>`],
  ];

  it.each(CONVERSION_CASES)('読み替えた記録は、%sに読み替えを 1 回だけかける', (_, valueOf, expected) => {
    expect(valueOf()).toEqual(expected);
  });
});
