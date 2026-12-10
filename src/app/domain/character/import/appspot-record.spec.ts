// 倉庫の記録の単体テスト。
// 倉庫の入れ子のデータを、項目の道筋でたどって値を取り出し、項目があるかを見て、表の行を飛ばさずに取り出し、
// 取ってきたアドレスの鍵と、名前と発言の色を読み、取り出す値を読み替える処理を確かめる。
import { AppspotRecord } from '@axe/domain/character/import/appspot-record';

/** 架空の鍵 test0001 のデータのアドレス */
const DATA_URL = 'https://character-sheets.appspot.com/satasupe/display?ajax=1&base64Image=1&key=test0001';

/** 符号にした文字を含む架空の鍵 a/b のデータのアドレス */
const ENCODED_KEY_URL = 'https://character-sheets.appspot.com/satasupe/display?ajax=1&base64Image=1&key=a%2Fb';

/** 架空の入れ子の倉庫のデータ */
const NESTED_DATA = {
  base: { name: '架空の運び屋', abl: { crime: { value: '3' } }, gift: null },
  empty: '',
  list: [{ name: '試しの品' }],
  word: '試しの文字',
  notTable: { name: '試しの品' },
};

/** 名称のある行の間に、全部の値が null の行と、オブジェクトでない行と、項目のない行を挟んだ架空の表 */
const MIXED_ROWS = [
  { name: '試しの銃' },
  { name: null, aim: null },
  null,
  '試しの文字',
  7,
  ['試しの配列'],
  {},
  { name: '試しの刀' },
];

/** 読み替えを確かめる架空のデータ */
const CONVERTED_SOURCE = { base: { name: '架空の運び屋' }, weapons: [{ name: '試しの銃' }, null] };

/** 倉庫のデータと項目の道筋を渡す組。名前と期待値と、記録にする倉庫のデータと項目の道筋 */
type DataPathCase<Expected> = {
  name: string;
  expected: Expected;
  params: readonly [raw: unknown, path: string];
};

/** 項目の道筋を渡す組。期待値と、項目の道筋 */
type PathCase<Expected> = {
  expected: Expected;
  params: readonly [path: string];
};

/** 取ってきたアドレスを渡す組。名前と期待値と、取ってきたアドレス */
type FetchedUrlCase = {
  name: string;
  expected: string;
  params: readonly [fetchedUrl: string | undefined];
};

/** 倉庫のデータを渡す組。名前と期待値と、記録にする倉庫のデータ */
type DataCase = {
  name: string;
  expected: string;
  params: readonly [raw: unknown];
};

/**
 * 値を < と > で囲む読み替え。かけた回数だけ囲みが重なる。
 *
 * @param value シートの値
 * @returns 囲んだ値
 */
const wrap = (value: string): string => `<${value}>`;

describe('倉庫の記録（サタスペの仕様書「取り込むシート」「基本の項目」）', () => {
  const record = new AppspotRecord(NESTED_DATA);
  const converted = new AppspotRecord(CONVERTED_SOURCE, DATA_URL).convertedBy(wrap);
  const unfetched = new AppspotRecord(CONVERTED_SOURCE).convertedBy(wrap);

  it('文字の値は、前後の空白も除かずに、書かれたまま取り出す', () => {
    expect(new AppspotRecord({ item: ' 前後に空白 ' }).text('item')).toBe(' 前後に空白 ');
  });

  it.each<DataPathCase<string>>([
    {
      name: '値が数 7 の項目',
      expected: '7',
      params: [{ item: 7 }, 'item'],
    },
    {
      name: '入れ子の項目 base.abl.crime.value',
      expected: '3',
      params: [NESTED_DATA, 'base.abl.crime.value'],
    },
  ])('$name から取り出す値は「$expected」（代表的な値）', ({ expected, params: [raw, path] }) => {
    const actual = new AppspotRecord(raw).text(path);
    expect(actual).toBe(expected);
  });

  it.each<DataPathCase<string>>([
    {
      name: 'ない項目 base.missing',
      expected: '',
      params: [NESTED_DATA, 'base.missing'],
    },
  ])('$name から取り出す値は「$expected」（境界値）', ({ expected, params: [raw, path] }) => {
    const actual = new AppspotRecord(raw).text(path);
    expect(actual).toBe(expected);
  });

  it.each<DataPathCase<string>>([
    {
      name: '値が数 0 の項目',
      expected: '0',
      params: [{ item: 0 }, 'item'],
    },
    {
      name: '値が数 -3.5 の項目',
      expected: '-3.5',
      params: [{ item: -3.5 }, 'item'],
    },
  ])('$name から取り出す値は「$expected」（間違えやすいケース）', ({ expected, params: [raw, path] }) => {
    const actual = new AppspotRecord(raw).text(path);
    expect(actual).toBe(expected);
  });

  it.each<DataPathCase<string>>([
    // 「値は文字か数」を破る（オブジェクトの値）
    {
      name: '値が文字でも数でもない項目',
      expected: '',
      params: [{ item: { value: '7' } }, 'item'],
    },
  ])('$name から取り出す値は「$expected」（エラーケース）', ({ expected, params: [raw, path] }) => {
    const actual = new AppspotRecord(raw).text(path);
    expect(actual).toBe(expected);
  });

  it.each<DataPathCase<boolean>>([
    {
      name: '値が文字の道筋 word',
      expected: true,
      params: [NESTED_DATA, 'word'],
    },
    {
      name: '入れ子の道筋 base.abl.crime.value',
      expected: true,
      params: [NESTED_DATA, 'base.abl.crime.value'],
    },
  ])('$name に項目があるかは $expected（代表的な値）', ({ expected, params: [raw, path] }) => {
    const actual = new AppspotRecord(raw).has(path);
    expect(actual).toBe(expected);
  });

  it.each<DataPathCase<boolean>>([
    {
      name: '値が空の文字の道筋 empty',
      expected: true,
      params: [NESTED_DATA, 'empty'],
    },
    {
      name: '値が null の道筋 base.gift',
      expected: true,
      params: [NESTED_DATA, 'base.gift'],
    },
  ])('$name に項目があるかは、値を問わずに $expected（境界値）', ({ expected, params: [raw, path] }) => {
    const actual = new AppspotRecord(raw).has(path);
    expect(actual).toBe(expected);
  });

  it.each<DataPathCase<boolean>>([
    {
      name: '値が配列の道筋 list',
      expected: true,
      params: [NESTED_DATA, 'list'],
    },
    {
      name: '値がオブジェクトの道筋 base.abl',
      expected: true,
      params: [NESTED_DATA, 'base.abl'],
    },
  ])('$name に項目があるかは、値を問わずに $expected（特殊ケース）', ({ expected, params: [raw, path] }) => {
    const actual = new AppspotRecord(raw).has(path);
    expect(actual).toBe(expected);
  });

  it.each<DataPathCase<boolean>>([
    {
      name: '配列でないオブジェクトのデータの道筋 0',
      expected: true,
      params: [{ '0': '試しの品' }, '0'],
    },
  ])('$name に項目があるかは $expected（間違えやすいケース）', ({ expected, params: [raw, path] }) => {
    const actual = new AppspotRecord(raw).has(path);
    expect(actual).toBe(expected);
  });

  it.each<DataPathCase<boolean>>([
    // 「たどった値が道筋の名前の項目を持つ」を破る（ない項目）
    {
      name: 'ない項目の道筋 base.missing',
      expected: false,
      params: [NESTED_DATA, 'base.missing'],
    },
    // 「途中の値は配列でないオブジェクト」を破る（途中の値が配列）
    {
      name: '途中の値が配列の道筋 list.0.name',
      expected: false,
      params: [NESTED_DATA, 'list.0.name'],
    },
    // 「道筋の名前はデータの項目の名前」を破る（オブジェクトが元から持つ名前）
    {
      name: '元から持つ名前の道筋 constructor',
      expected: false,
      params: [NESTED_DATA, 'constructor'],
    },
    // 「データは配列でないオブジェクト」を破る（データが配列で、道筋 0 は要素に当たる）
    {
      name: '配列のデータの道筋 0',
      expected: false,
      params: [[{ name: '試しの品' }], '0'],
    },
    // 「データは配列でないオブジェクト」を破る（オブジェクトでないデータ）
    {
      name: 'null のデータの道筋 0',
      expected: false,
      params: [null, '0'],
    },
  ])('$name に項目があるかは $expected（エラーケース）', ({ expected, params: [raw, path] }) => {
    const actual = new AppspotRecord(raw).has(path);
    expect(actual).toBe(expected);
  });

  it('表の全部の行を、全部の値が null の行とオブジェクトでない行も飛ばさずに、表の順に行の記録として取り出す', () => {
    const rows = new AppspotRecord({ weapons: MIXED_ROWS }).rows('weapons');
    expect(rows.map((row) => row.text('name'))).toEqual(['試しの銃', '', '', '', '', '', '', '試しの刀']);
  });

  it('行の記録も、点で区切った道筋で入れ子の項目の値を取り出す', () => {
    const [row] = new AppspotRecord({ karma: [{ talent: { name: '試しの異能', use: 3 } }] }).rows('karma');
    expect(row.text('talent.name')).toBe('試しの異能');
    expect(row.text('talent.use')).toBe('3');
    expect(row.text('talent.missing')).toBe('');
  });

  it.each<PathCase<string[]>>([
    {
      expected: ['試しの品'],
      params: ['list'],
    },
  ])('道筋 $params の表から取り出した行の記録の名前は $expected（代表的な値）', ({ expected, params }) => {
    const actual = record.rows(...params).map((row) => row.text('name'));
    expect(actual).toEqual(expected);
  });

  it.each<PathCase<string[]>>([
    // 「道筋の項目は配列」を破る（値が配列でないオブジェクト）
    { expected: [], params: ['notTable'] },
    // 「道筋の項目は配列」を破る（ない項目）
    { expected: [], params: ['missing'] },
  ])('表でない道筋 $params から取り出した行の記録の名前は $expected（エラーケース）', ({ expected, params }) => {
    const actual = record.rows(...params).map((row) => row.text('name'));
    expect(actual).toEqual(expected);
  });

  it('空の表は、行の記録がない', () => {
    expect(new AppspotRecord({ weapons: [] }).rows('weapons')).toEqual([]);
  });

  it.each<FetchedUrlCase>([
    {
      name: '鍵 test0001 のデータのアドレスから取ってきた',
      expected: 'test0001',
      params: [DATA_URL],
    },
  ])('$name、データの項目 key を持つ記録の鍵は「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = new AppspotRecord({ key: 'test9999' }, ...params).key();
    expect(actual).toBe(expected);
  });

  it.each<FetchedUrlCase>([
    {
      name: '取ってきたアドレスがない',
      expected: '',
      params: [undefined],
    },
  ])('$name、データの項目 key を持つ記録の鍵は「$expected」（境界値）', ({ expected, params }) => {
    const actual = new AppspotRecord({ key: 'test9999' }, ...params).key();
    expect(actual).toBe(expected);
  });

  it.each<FetchedUrlCase>([
    {
      name: '符号にした文字を含む鍵 a/b のアドレスから取ってきた',
      expected: 'a/b',
      params: [ENCODED_KEY_URL],
    },
  ])('$name、データの項目 key を持つ記録の鍵は「$expected」（間違えやすいケース）', ({ expected, params }) => {
    const actual = new AppspotRecord({ key: 'test9999' }, ...params).key();
    expect(actual).toBe(expected);
  });

  it.each<FetchedUrlCase>([
    // 「取ってきたアドレスは key を持つ」を破る
    {
      name: 'key のないアドレスから取ってきた',
      expected: '',
      params: ['https://character-sheets.appspot.com/satasupe/display?ajax=1&base64Image=1'],
    },
  ])('$name、データの項目 key を持つ記録の鍵は「$expected」（エラーケース）', ({ expected, params }) => {
    const actual = new AppspotRecord({ key: 'test9999' }, ...params).key();
    expect(actual).toBe(expected);
  });

  it('名前は、項目 base.name の値を書かれたまま返す（ほかの名前の項目は読まない）', () => {
    const named = new AppspotRecord({ name: '試しの別の名前', base: { name: ' 架空の運び屋 ' } });
    expect(named.name()).toBe(' 架空の運び屋 ');
  });

  it.each<DataCase>([
    {
      name: '項目 base.name がないデータ',
      expected: '',
      params: [{ name: '試しの別の名前', base: {} }],
    },
    {
      name: '項目 base.name の値が null のデータ',
      expected: '',
      params: [{ base: { name: null } }],
    },
  ])('$name の名前は「$expected」（境界値）', ({ expected, params }) => {
    const actual = new AppspotRecord(...params).name();
    expect(actual).toBe(expected);
  });

  it('発言の色は、倉庫のデータに元がないので、色らしい項目があっても、読み替えた記録でも、空の文字', () => {
    const colored = new AppspotRecord({ color: '#336699', base: { color: '#336699' } }, DATA_URL);
    expect(colored.color()).toBe('');
    expect(colored.convertedBy(wrap).color()).toBe('');
  });

  const CONVERSION_CASES: readonly (readonly [string, () => unknown, unknown])[] = [
    ['値', () => converted.text('base.name'), '<架空の運び屋>'],
    ['ない項目の値', () => converted.text('base.missing'), '<>'],
    ['行の記録の値', () => converted.rows('weapons').map((row) => row.text('name')), ['<試しの銃>', '<>']],
    ['鍵', () => converted.key(), '<test0001>'],
    ['取ってきたアドレスのない記録の鍵', () => unfetched.key(), '<>'],
    ['名前', () => converted.name(), '<架空の運び屋>'],
  ];

  it.each(CONVERSION_CASES)('読み替えた記録は、%sに読み替えを 1 回だけかける', (_, valueOf, expected) => {
    expect(valueOf()).toEqual(expected);
  });

  it('読み替えた記録をまた読み替えると、前の読み替えを重ねずに、新しい読み替えだけをかける', () => {
    const twice = converted.convertedBy((value) => `[${value}]`);
    expect(twice.text('base.name')).toBe('[架空の運び屋]');
    expect(twice.key()).toBe('[test0001]');
    expect(twice.rows('weapons')[0].text('name')).toBe('[試しの銃]');
  });

  it('読み替えた記録を作っても、元の記録の値は読み替えない', () => {
    const original = new AppspotRecord(CONVERTED_SOURCE, DATA_URL);
    original.convertedBy(wrap);
    expect(original.text('base.name')).toBe('架空の運び屋');
    expect(original.key()).toBe('test0001');
  });

  it('読み替えた記録でも、項目があるかは同じに見る', () => {
    expect(converted.has('base.name')).toBe(true);
    expect(converted.has('base.missing')).toBe(false);
  });
});
