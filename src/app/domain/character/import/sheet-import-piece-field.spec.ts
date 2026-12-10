// 項目の作り方の単体テスト。
// 項目の名前と種別と設定と初期値と取り込む値から、取り込んだコマの項目を作る処理を確かめる。
import {
  PieceField,
  PieceResourceField,
  PieceResourceValues,
  PieceSingleValueField,
} from '@axe/domain/character/import/sheet-import-piece-contents';
import {
  calcPieceFieldOf,
  notePieceFieldOf,
  numberPieceFieldOf,
  PieceFieldOptions,
  resourcePieceFieldOf,
  textPieceFieldOf,
} from '@axe/domain/character/import/sheet-import-piece-field';

/** 値を 1 つ持つ項目の作り方 */
type SingleValueFieldMaker = (
  name: string,
  value: string,
  options?: PieceFieldOptions<string>
) => PieceSingleValueField;

/** テキストと長文の項目の作り方と、それが付ける種別 */
const TEXT_MAKERS: readonly { readonly kind: 'text' | 'note'; readonly maker: SingleValueFieldMaker }[] = [
  { kind: 'text', maker: textPieceFieldOf },
  { kind: 'note', maker: notePieceFieldOf },
];

/** 渡す設定 */
const SETTINGS = { unit: 'm', min: 0, changeEffect: true };

describe('項目の作り方（共通の仕様書「シートの取り込みの仕様書」）', () => {
  describe.each(TEXT_MAKERS)('$kind の項目', ({ kind, maker }) => {
    it.each<{ expected: PieceSingleValueField; params: Parameters<SingleValueFieldMaker> }>([
      {
        expected: { kind, name: '名前', settings: {}, initial: '片手', value: 'a' },
        params: ['名前', 'a', { initial: '片手' }],
      },
    ])('$params から作る項目の値は「$expected.value」（代表的な値）', ({ expected, params }) => {
      const actual = maker(...params);
      expect(actual).toStrictEqual(expected);
    });

    it.each<{ expected: PieceSingleValueField; params: Parameters<SingleValueFieldMaker> }>([
      {
        expected: { kind, name: '名前', settings: {}, initial: '片手', value: '   ' },
        params: ['名前', '   ', { initial: '片手' }],
      },
      {
        expected: { kind, name: '名前', settings: {}, initial: '片手', value: '片手' },
        params: ['名前', '', { initial: '片手' }],
      },
    ])('$params から作る項目の値は「$expected.value」（境界値）', ({ expected, params }) => {
      const actual = maker(...params);
      expect(actual).toStrictEqual(expected);
    });

    it.each<{ expected: PieceSingleValueField; params: Parameters<SingleValueFieldMaker> }>([
      {
        expected: { kind, name: '名前', settings: {}, initial: '', value: '' },
        params: ['名前', '', undefined],
      },
    ])('$params から作る項目の値は「$expected.value」（特殊ケース）', ({ expected, params }) => {
      const actual = maker(...params);
      expect(actual).toStrictEqual(expected);
    });

    it.each<{ expected: PieceSingleValueField; params: Parameters<SingleValueFieldMaker> }>([
      {
        expected: { kind, name: '名前', settings: {}, initial: '片手', value: ' a ' },
        params: ['名前', ' a ', { initial: '片手' }],
      },
      {
        expected: { kind, name: '名前', settings: {}, initial: '片手', value: '0' },
        params: ['名前', '0', { initial: '片手' }],
      },
    ])('$params から作る項目の値は「$expected.value」（間違えやすいケース）', ({ expected, params }) => {
      const actual = maker(...params);
      expect(actual).toStrictEqual(expected);
    });
  });

  it.each<{ expected: PieceSingleValueField; params: Parameters<typeof numberPieceFieldOf> }>([
    {
      expected: { kind: 'number', name: '名前', settings: {}, initial: '1', value: '5' },
      params: ['名前', '5', { initial: '1' }],
    },
    {
      expected: { kind: 'number', name: '名前', settings: {}, initial: '1', value: '-3' },
      params: ['名前', '-3', { initial: '1' }],
    },
  ])('$params から作る数値の項目の値は「$expected.value」（代表的な値）', ({ expected, params }) => {
    const actual = numberPieceFieldOf(...params);
    expect(actual).toStrictEqual(expected);
  });

  it.each<{ expected: PieceSingleValueField; params: Parameters<typeof numberPieceFieldOf> }>([
    {
      expected: { kind: 'number', name: '名前', settings: {}, initial: '1', value: '1' },
      params: ['名前', '', { initial: '1' }],
    },
  ])('$params から作る数値の項目の値は「$expected.value」（境界値）', ({ expected, params }) => {
    const actual = numberPieceFieldOf(...params);
    expect(actual).toStrictEqual(expected);
  });

  it.each<{ expected: PieceSingleValueField; params: Parameters<typeof numberPieceFieldOf> }>([
    {
      expected: { kind: 'number', name: '名前', settings: {}, initial: '1', value: ' 5 ' },
      params: ['名前', ' 5 ', { initial: '1' }],
    },
    {
      expected: { kind: 'number', name: '名前', settings: {}, initial: '1', value: '+2' },
      params: ['名前', '+2', { initial: '1' }],
    },
    {
      expected: { kind: 'number', name: '名前', settings: {}, initial: '1', value: '.5' },
      params: ['名前', '.5', { initial: '1' }],
    },
    {
      expected: { kind: 'number', name: '名前', settings: {}, initial: '1', value: '5.' },
      params: ['名前', '5.', { initial: '1' }],
    },
  ])('$params から作る数値の項目の値は「$expected.value」（間違えやすいケース）', ({ expected, params }) => {
    const actual = numberPieceFieldOf(...params);
    expect(actual).toStrictEqual(expected);
  });

  it.each<{ expected: PieceSingleValueField; params: Parameters<typeof numberPieceFieldOf> }>([
    // 「10 進の数」を破る
    {
      expected: { kind: 'number', name: '名前', settings: {}, initial: '1', value: '1' },
      params: ['名前', '5点', { initial: '1' }],
    },
  ])('定義の外の値 $params から作る数値の項目の値は「$expected.value」（エラーケース）', ({ expected, params }) => {
    const actual = numberPieceFieldOf(...params);
    expect(actual).toStrictEqual(expected);
  });

  it.each<{ expected: PieceResourceValues; params: Parameters<typeof resourcePieceFieldOf> }>([
    {
      expected: { current: '3', max: '8' },
      params: ['HP', { current: '3', max: '8' }, { initial: { current: '10', max: '10' } }],
    },
    {
      expected: { current: '3', max: '8' },
      params: ['HP', { current: '3', max: '8' }, { initial: { max: '7' } }],
    },
    {
      expected: { current: '3', max: '8' },
      params: ['HP', { current: '3', max: '8' }, { initial: undefined }],
    },
  ])('リソースの値 $params.1 は初期値 $params.2.initial なら $expected（代表的な値）', ({ expected, params }) => {
    const actual = resourcePieceFieldOf(...params).value;
    expect(actual).toStrictEqual(expected);
  });

  it.each<{ expected: PieceResourceValues; params: Parameters<typeof resourcePieceFieldOf> }>([
    {
      expected: { current: '10', max: '8' },
      params: ['HP', { current: '', max: '8' }, { initial: { current: '10', max: '10' } }],
    },
    {
      expected: { current: '', max: '8' },
      params: ['HP', { current: '', max: '8' }, { initial: { max: '7' } }],
    },
    {
      expected: { current: '', max: '8' },
      params: ['HP', { current: '', max: '8' }, { initial: undefined }],
    },
  ])('リソースの値 $params.1 は初期値 $params.2.initial なら $expected（境界値）', ({ expected, params }) => {
    const actual = resourcePieceFieldOf(...params).value;
    expect(actual).toStrictEqual(expected);
  });

  it.each<{ expected: PieceResourceValues; params: Parameters<typeof resourcePieceFieldOf> }>([
    // 最大値が「10 進の数」を破る
    {
      expected: { current: '3', max: '10' },
      params: ['HP', { current: '3', max: 'abc' }, { initial: { current: '10', max: '10' } }],
    },
    // 現在値が「10 進の数」を破る
    {
      expected: { current: '10', max: '10' },
      params: ['HP', { current: 'x', max: '' }, { initial: { current: '10', max: '10' } }],
    },
    // 最大値が「10 進の数」を破る
    {
      expected: { current: '3', max: '7' },
      params: ['HP', { current: '3', max: 'abc' }, { initial: { max: '7' } }],
    },
    // 現在値が「10 進の数」を破る
    {
      expected: { current: '', max: '7' },
      params: ['HP', { current: 'x', max: '' }, { initial: { max: '7' } }],
    },
    // 最大値が「10 進の数」を破る
    {
      expected: { current: '3', max: '' },
      params: ['HP', { current: '3', max: 'abc' }, { initial: undefined }],
    },
    // 現在値が「10 進の数」を破る
    {
      expected: { current: '', max: '' },
      params: ['HP', { current: 'x', max: '' }, { initial: undefined }],
    },
  ])('定義の外の値 $params.1 は初期値 $params.2.initial なら $expected（エラーケース）', ({ expected, params }) => {
    const actual = resourcePieceFieldOf(...params).value;
    expect(actual).toStrictEqual(expected);
  });

  it.each<{ expected: PieceResourceField; params: Parameters<typeof resourcePieceFieldOf> }>([
    {
      expected: {
        kind: 'resource',
        name: 'HP',
        settings: {},
        initial: { current: '10', max: '10' },
        value: { current: '3', max: '8' },
      },
      params: ['HP', { current: '3', max: '8' }, { initial: { current: '10', max: '10' } }],
    },
  ])('初期値 $params.2.initial の項目の初期値は $expected.initial（代表的な値）', ({ expected, params }) => {
    const actual = resourcePieceFieldOf(...params);
    expect(actual).toStrictEqual(expected);
  });

  it.each<{ expected: PieceResourceField; params: Parameters<typeof resourcePieceFieldOf> }>([
    {
      expected: {
        kind: 'resource',
        name: 'HP',
        settings: {},
        initial: { current: '', max: '' },
        value: { current: '3', max: '8' },
      },
      params: ['HP', { current: '3', max: '8' }, undefined],
    },
  ])('初期値 $params.2.initial の項目の初期値は $expected.initial（特殊ケース）', ({ expected, params }) => {
    const actual = resourcePieceFieldOf(...params);
    expect(actual).toStrictEqual(expected);
  });

  it.each<{ expected: PieceResourceField; params: Parameters<typeof resourcePieceFieldOf> }>([
    {
      expected: {
        kind: 'resource',
        name: 'HP',
        settings: {},
        initial: { current: '', max: '7' },
        value: { current: '3', max: '8' },
      },
      params: ['HP', { current: '3', max: '8' }, { initial: { max: '7' } }],
    },
    {
      expected: {
        kind: 'resource',
        name: 'HP',
        settings: {},
        initial: { current: '10', max: '' },
        value: { current: '3', max: '8' },
      },
      params: ['HP', { current: '3', max: '8' }, { initial: { current: '10' } }],
    },
  ])('初期値 $params.2.initial の項目の初期値は $expected.initial（間違えやすいケース）', ({ expected, params }) => {
    const actual = resourcePieceFieldOf(...params);
    expect(actual).toStrictEqual(expected);
  });

  it('計算は名前と計算式を含む設定を持ち値と初期値を持たない', () => {
    expect(calcPieceFieldOf('合計', { formula: '体力+知力', min: 0 })).toStrictEqual({
      kind: 'calc',
      name: '合計',
      settings: { formula: '体力+知力', min: 0 },
    });
  });

  it.each([
    ['テキスト', textPieceFieldOf('名前', 'a', { settings: SETTINGS }), SETTINGS],
    ['長文', notePieceFieldOf('名前', 'a', { settings: SETTINGS }), SETTINGS],
    ['数値', numberPieceFieldOf('名前', '1', { settings: SETTINGS }), SETTINGS],
    ['リソース', resourcePieceFieldOf('名前', { current: '1', max: '1' }, { settings: SETTINGS }), SETTINGS],
    ['計算', calcPieceFieldOf('名前', { ...SETTINGS, formula: '1' }), { ...SETTINGS, formula: '1' }],
  ])('%s の項目は渡した設定を持つ', (_kind, field, expected) => {
    expect(field.settings).toStrictEqual(expected);
  });

  it.each([
    ['テキスト', textPieceFieldOf('名前', 'a')],
    ['長文', notePieceFieldOf('名前', 'a')],
    ['数値', numberPieceFieldOf('名前', '1')],
    ['リソース', resourcePieceFieldOf('名前', { current: '1', max: '1' })],
    ['初期値だけを渡したテキスト', textPieceFieldOf('名前', 'a', { initial: 'b' })],
  ])('%s の項目は設定を渡さなければ空の設定を持つ', (_kind, field) => {
    expect(field.settings).toStrictEqual({});
  });

  /** 5 つの作り方が作った項目。種別ごとに 1 つ */
  const FIELDS_BY_KIND: Record<PieceField['kind'], PieceField> = {
    text: textPieceFieldOf('名前', 'a'),
    note: notePieceFieldOf('名前', 'a'),
    number: numberPieceFieldOf('名前', '1'),
    resource: resourcePieceFieldOf('名前', { current: '1', max: '1' }),
    calc: calcPieceFieldOf('名前', { formula: '1' }),
  };

  it('種別を当てた作り方は 5 つ', () => {
    expect(Object.keys(FIELDS_BY_KIND)).toHaveLength(5);
  });

  it.each(Object.entries(FIELDS_BY_KIND))('種別 %s の作り方はその種別を付ける', (kind, field) => {
    expect(field.kind).toBe(kind);
  });
});
