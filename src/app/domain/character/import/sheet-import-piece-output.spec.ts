// コマの中身の出し方の単体テスト。
// 取り込んだコマの中身を取り込みの中間の形にする処理と、その中間の形をアックスの組み立てに通したコマを確かめる。
import { GameCharacter } from '@axe/domain/character/game-character';
import { ImportedField, ImportSourceFormat } from '@axe/domain/character/import/imported-character';
import { ImportedCharacterFactory } from '@axe/domain/character/import/imported-character-factory';
import { PaletteBlock } from '@axe/domain/character/import/imported-palette-blocks';
import {
  PieceContents,
  PieceField,
  PieceGroup,
  PieceSection,
  PieceSingleValueField,
} from '@axe/domain/character/import/sheet-import-piece-contents';
import { importedCharacterOfPiece } from '@axe/domain/character/import/sheet-import-piece-output';
import { DataElement, DataElementFieldType } from '@axe/domain/data/data-element';

/** 基本の項目だけを持ち、ゲームデータとパレットの見出しのないコマの中身 */
const CONTENTS: PieceContents = {
  name: '試しの者',
  color: '#123456',
  dicebot: 'DiceBot',
  gameData: [],
  paletteHeadings: [],
};

/** 架空のシートのアドレス */
const SHEET_URL = 'https://example.invalid/sheet';

/** 名前が「メモ」のテキストの項目 */
const TEXT_FIELD: PieceSingleValueField = { kind: 'text', name: 'メモ', settings: {}, initial: '', value: 'a' };

/** 名前が「メモ」のテキストの項目を移した中間の形の項目 */
const IMPORTED_TEXT_FIELD: ImportedField = { label: 'メモ', value: 'a', kind: 'text', settings: {} };

/**
 * 基本の項目だけのコマの中身に、渡したものを重ねる。
 *
 * @param changes 重ねるもの
 * @returns コマの中身
 */
const contentsWith = (changes: Partial<PieceContents>): PieceContents => ({ ...CONTENTS, ...changes });

/**
 * 項目をセクション「能力」のグループ「基本」に置いたゲームデータを作る。
 *
 * @param fields 項目
 * @returns ゲームデータ
 */
const gameDataOf = (fields: readonly PieceField[]): PieceSection[] => [
  { name: '能力', groups: [{ name: '基本', fields }] },
];

/**
 * グループを 1 つセクション「乗物」に置いたゲームデータを作る。
 *
 * @param group グループ
 * @returns ゲームデータ
 */
const vehicleDataOf = (group: PieceGroup): PieceSection[] => [{ name: '乗物', groups: [group] }];

/**
 * ゲームデータだけを渡したコマの中身を中間の形にし、そのセクションを返す。
 *
 * @param gameData ゲームデータ
 * @returns 中間の形のセクション
 */
const sectionsOf = (gameData: readonly PieceSection[]) =>
  importedCharacterOfPiece('appspot', contentsWith({ gameData })).sections;

describe('コマの中身の出し方（共通の仕様書「シートの取り込みの仕様書」）', () => {
  /**
   * 項目をセクション「能力」のグループ「基本」に置いたゲームデータを中間の形にし、そのグループの項目を返す。
   *
   * @param fields 項目
   * @returns 中間の形の項目
   */
  const importedFieldsOf = (...fields: PieceField[]): ImportedField[] =>
    sectionsOf(gameDataOf(fields))[0].groups[0].fields;

  /** 種別ごとの、コマの項目を移した中間の形の項目と、そのコマの項目の組。型が種別の書き漏らしを見張る */
  const FIELDS_BY_KIND: Record<PieceField['kind'], { expected: ImportedField[]; params: [PieceField] }> = {
    text: {
      expected: [{ label: 'メモ', value: '架空のメモ', kind: 'text', settings: { unit: '行' } }],
      params: [{ kind: 'text', name: 'メモ', settings: { unit: '行' }, initial: '初期', value: '架空のメモ' }],
    },
    note: {
      expected: [{ label: '経歴', value: '1行目\n2行目', kind: 'note', settings: {} }],
      params: [{ kind: 'note', name: '経歴', settings: {}, initial: '', value: '1行目\n2行目' }],
    },
    number: {
      expected: [{ label: '体力', value: ' 12 ', kind: 'number', settings: { min: 0 } }],
      params: [{ kind: 'number', name: '体力', settings: { min: 0 }, initial: '10', value: ' 12 ' }],
    },
    resource: {
      expected: [
        {
          label: 'HP',
          value: ' 3 ',
          kind: 'number',
          extendedType: { kind: 'resource', max: ' 8' },
          settings: { min: 0, changeEffect: true },
        },
      ],
      params: [
        {
          kind: 'resource',
          name: 'HP',
          settings: { min: 0, changeEffect: true },
          initial: { current: '10', max: '10' },
          value: { current: ' 3 ', max: ' 8' },
        },
      ],
    },
    calc: {
      expected: [
        {
          label: '合計',
          value: '',
          kind: 'number',
          extendedType: { kind: 'calc', formula: '体力+知力' },
          settings: { unit: '点', min: 0 },
        },
      ],
      params: [{ kind: 'calc', name: '合計', settings: { formula: '体力+知力', unit: '点', min: 0 } }],
    },
  };

  /** 種別ごとの組に、種別を名前として付けた並び */
  const FIELD_CASES = Object.entries(FIELDS_BY_KIND).map(([name, fieldCase]) => ({ name, ...fieldCase }));

  it('当てた種別は 5 つ', () => {
    expect(FIELD_CASES).toHaveLength(5);
  });

  it.each(FIELD_CASES)('$name の種別の項目を中間の形の項目にする（代表的な値）', ({ expected, params }) => {
    const actual = importedFieldsOf(...params);
    expect(actual).toStrictEqual(expected);
  });

  it.each<{ name: string; expected: ImportedField['settings']; params: [PieceField] }>([
    {
      name: '計算式だけ',
      expected: {},
      params: [{ kind: 'calc', name: '合計', settings: { formula: '体力+知力' } }],
    },
    {
      name: '計算式と単位と最小値と増減の演出の全部',
      expected: { unit: '点', min: 0, changeEffect: true },
      params: [
        { kind: 'calc', name: '合計', settings: { formula: '体力+知力', unit: '点', min: 0, changeEffect: true } },
      ],
    },
  ])(
    '設定が $name の計算の項目は、計算式のほかの設定だけを中間の形の項目の設定にする（境界値）',
    ({ expected, params }) => {
      const actual = importedFieldsOf(...params)[0].settings;
      expect(actual).toStrictEqual(expected);
    }
  );

  it('項目のないグループの中のグループを除く', () => {
    const groups = [
      { name: '荷物', fields: [] },
      { name: '基本', fields: [TEXT_FIELD] },
    ];
    const [section] = sectionsOf(vehicleDataOf({ name: '架空の車', fields: [TEXT_FIELD], groups }));
    expect(section.groups[0].groups).toStrictEqual([{ label: '基本', fields: [IMPORTED_TEXT_FIELD] }]);
  });

  it('項目がなくても項目のあるグループの中のグループを持つグループは残す', () => {
    const cargo = { name: '荷物', fields: [TEXT_FIELD] };
    const [section] = sectionsOf(vehicleDataOf({ name: '架空の車', fields: [], groups: [cargo] }));
    expect(section.groups).toStrictEqual([
      { label: '架空の車', fields: [], groups: [{ label: '荷物', fields: [IMPORTED_TEXT_FIELD] }] },
    ]);
  });

  it('項目がなく項目のないグループの中のグループだけを持つグループを除く', () => {
    const empty = { name: '架空の車', fields: [], groups: [{ name: '荷物', fields: [] }] };
    const [section] = sectionsOf([{ name: '乗物', groups: [empty, { name: '架空の船', fields: [TEXT_FIELD] }] }]);
    expect(section.groups.map((group) => group.label)).toEqual(['架空の船']);
  });

  /**
   * セクションを、項目のあるセクション「能力」の前に置いたゲームデータを中間の形にし、残ったセクションの名前を返す。
   *
   * @param section 前に置くセクション
   * @returns 中間の形のセクションの名前。並んだ順
   */
  const remainingSectionLabelsOf = (section: PieceSection): string[] =>
    sectionsOf([section, ...gameDataOf([TEXT_FIELD])]).map((imported) => imported.label);

  it.each<{ name: string; expected: string[]; params: [PieceSection] }>([
    // 「中身のあるセクションは中身のあるグループを持つ」を破る（持つグループに中身がない）
    {
      name: '中身のないグループだけを持つセクション',
      expected: ['能力'],
      params: [{ name: '空', groups: [{ name: '基本', fields: [] }] }],
    },
    // 「中身のあるセクションは中身のあるグループを持つ」を破る（グループがない）
    { name: 'グループのないセクション', expected: ['能力'], params: [{ name: '空', groups: [] }] },
  ])('$name を除き残るセクションは $expected（エラーケース）', ({ expected, params }) => {
    const actual = remainingSectionLabelsOf(...params);
    expect(actual).toEqual(expected);
  });

  it('ゲームデータの並びを変えない（セクションとグループとグループの中のグループと項目）', () => {
    // 文字の順に並べると逆になる名前の並び
    const names = ['甲', '乙'];
    const fields = names.map((name): PieceField => ({ ...TEXT_FIELD, name }));
    const innerGroups = names.map((name) => ({ name, fields }));
    const groups = names.map((name) => ({ name, fields, groups: innerGroups }));
    const importedFields = names.map((label) => ({ ...IMPORTED_TEXT_FIELD, label }));
    const importedInnerGroups = names.map((label) => ({ label, fields: importedFields }));
    const importedGroups = names.map((label) => ({ label, fields: importedFields, groups: importedInnerGroups }));
    const expected = names.map((label) => ({ label, groups: importedGroups }));
    expect(sectionsOf(names.map((name) => ({ name, groups })))).toStrictEqual(expected);
  });

  it('セクションとグループとグループの中のグループの設定を置き設定がなければ置かない', () => {
    const sections = sectionsOf([
      {
        name: '武器',
        settings: { table: true },
        groups: [
          {
            name: '試しの剣',
            settings: { popup: true },
            fields: [TEXT_FIELD],
            groups: [
              { name: '基本', settings: { popup: true }, fields: [TEXT_FIELD] },
              { name: '荷物', fields: [TEXT_FIELD] },
            ],
          },
        ],
      },
      { name: '能力', groups: [{ name: '基本', fields: [TEXT_FIELD] }] },
    ]);
    expect(sections).toStrictEqual([
      {
        label: '武器',
        settings: { table: true },
        groups: [
          {
            label: '試しの剣',
            settings: { popup: true },
            fields: [IMPORTED_TEXT_FIELD],
            groups: [
              { label: '基本', settings: { popup: true }, fields: [IMPORTED_TEXT_FIELD] },
              { label: '荷物', fields: [IMPORTED_TEXT_FIELD] },
            ],
          },
        ],
      },
      { label: '能力', groups: [{ label: '基本', fields: [IMPORTED_TEXT_FIELD] }] },
    ]);
  });

  it('パレットの見出しをパレットの文にする（見出しの中の見出しと行の中の空の行を含む）', () => {
    const paletteHeadings: PaletteBlock[] = [
      { heading: '判定', lines: ['2D6+{体力}', '', '2D6+{知力}'] },
      {
        heading: '技',
        lines: ['2D6 ≪試しの構え≫'],
        groups: [
          { heading: '【開始】', lines: ['2D6 ≪試しの突き≫'] },
          { heading: '【終了】', lines: ['', '2D6 ≪試しの払い≫'] },
        ],
      },
    ];
    const { commands } = importedCharacterOfPiece('appspot', contentsWith({ paletteHeadings }));
    expect(commands).toBe(
      [
        '//--- 判定',
        '2D6+{体力}',
        '',
        '2D6+{知力}',
        '',
        '//--- 技',
        '2D6 ≪試しの構え≫',
        '//--- 【開始】',
        '2D6 ≪試しの突き≫',
        '',
        '//--- 【終了】',
        '',
        '2D6 ≪試しの払い≫',
      ].join('\n')
    );
  });

  it('中間の形のリソースとパラメータとメモと参照元とイニシアチブを空のままにする', () => {
    const imported = importedCharacterOfPiece('appspot', contentsWith({ gameData: gameDataOf([TEXT_FIELD]) }));
    const { statuses, params, memo, externalUrl, initiative } = imported;
    expect([statuses, params, memo, externalUrl, initiative]).toStrictEqual([[], [], '', '', null]);
  });

  /** どのサイトから来たかの全部。型が書き漏らしを見張る */
  const SOURCE_FORMATS: Record<ImportSourceFormat, true> = {
    ccfolia: true,
    charasheet: true,
    appspot: true,
    ytsheet: true,
    udonarium: true,
    unknown: true,
  };

  /** どのサイトから来たかの全部を 1 つずつ渡す組。期待値は渡したものと同じ */
  const SOURCE_FORMAT_CASES = (Object.keys(SOURCE_FORMATS) as ImportSourceFormat[]).map((format) => ({
    expected: format,
    params: [format] as const,
  }));

  it.each(SOURCE_FORMAT_CASES)(
    'どのサイトから来たか $params を中間の形に $expected と書く（代表的な値）',
    ({ expected, params }) => {
      const actual = importedCharacterOfPiece(...params, CONTENTS).sourceFormat;
      expect(actual).toBe(expected);
    }
  );
});

describe('取り込んだコマの基本の項目（共通の仕様書「取り込んだコマの基本の項目」）', () => {
  /**
   * 名前と発言の色とダイスボットを変えたコマの中身を中間の形にし、その名前と発言の色とダイスボットを返す。
   *
   * @param name 名前のシートの値
   * @param color 発言の色のシートの値
   * @param dicebot ダイスボット
   * @returns 中間の形の名前と発言の色とダイスボットの並び
   */
  const basicItemsOf = (name: string, color: string, dicebot: string): string[] => {
    const imported = importedCharacterOfPiece('appspot', contentsWith({ name, color, dicebot }));
    return [imported.name, imported.color, imported.dicebot];
  };

  it.each<{ expected: string[]; params: [string, string, string] }>([
    { expected: ['試しの者', '＃１２３', ' DiceBot '], params: ['試しの者', '＃１２３', ' DiceBot '] },
  ])('名前と発言の色とダイスボット $params を $expected のまま置く（代表的な値）', ({ expected, params }) => {
    const actual = basicItemsOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<{ expected: string[]; params: [string, string, string] }>([
    // 空の名前は空のまま渡す
    { expected: ['', '＃１２３', ' DiceBot '], params: ['', '＃１２３', ' DiceBot '] },
  ])('名前と発言の色とダイスボット $params を $expected のまま置く（境界値）', ({ expected, params }) => {
    const actual = basicItemsOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<{ expected: string[]; params: [string, string, string] }>([
    // 前後に空白のある名前も前後の空白を除かない
    { expected: [' 試しの者 ', '＃１２３', ' DiceBot '], params: [' 試しの者 ', '＃１２３', ' DiceBot '] },
  ])('名前と発言の色とダイスボット $params を $expected のまま置く（間違えやすいケース）', ({ expected, params }) => {
    const actual = basicItemsOf(...params);
    expect(actual).toEqual(expected);
  });

  /**
   * コマの中身を中間の形にしてアックスの組み立てでコマにし、渡した処理が終わったら（処理が失敗しても）コマを片付ける。
   *
   * @param contents コマの中身
   * @param use コマを使う処理
   * @returns コマを使う処理が返した値
   */
  const withPiece = <Result>(contents: PieceContents, use: (piece: GameCharacter) => Result): Result => {
    const piece = ImportedCharacterFactory.create(importedCharacterOfPiece('appspot', contents), '');
    try {
      return use(piece);
    } finally {
      piece.destroy();
    }
  };

  /**
   * 名前だけを変えたコマの中身をアックスの組み立てでコマにし、コマの名前を返す。
   *
   * @param name 名前のシートの値
   * @returns コマの名前
   */
  const pieceNameOf = (name: string) => withPiece(contentsWith({ name }), (piece) => piece.name);

  /**
   * 発言の色だけを変えたコマの中身をアックスの組み立てでコマにし、コマの発言の色を返す。
   *
   * @param color 発言の色のシートの値
   * @returns コマの最初の発言の色
   */
  const pieceColorOf = (color: string) => withPiece(contentsWith({ color }), (piece) => piece.chatColorCode[0]);

  it.each<{ expected: string; params: [string] }>([{ expected: '試しの者', params: ['試しの者'] }])(
    'アックスの組み立てを通すと名前 $params は $expected になる（代表的な値）',
    ({ expected, params }) => {
      const actual = pieceNameOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<{ expected: string; params: [string] }>([
    // 空の名前は名前の初期値になる
    { expected: 'インポートキャラクター', params: [''] },
  ])('アックスの組み立てを通すと名前 $params は $expected になる（境界値）', ({ expected, params }) => {
    const actual = pieceNameOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ expected: string; params: [string] }>([{ expected: '#123456', params: ['#123456'] }])(
    'アックスの組み立てを通すと発言の色 $params は $expected になる（代表的な値）',
    ({ expected, params }) => {
      const actual = pieceColorOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<{ expected: string; params: [string] }>([
    // 空の発言の色は発言の色の初期値の黒になる
    { expected: '#000000', params: [''] },
  ])('アックスの組み立てを通すと発言の色 $params は $expected になる（境界値）', ({ expected, params }) => {
    const actual = pieceColorOf(...params);
    expect(actual).toBe(expected);
  });

  it('アックスの組み立てを通すと長文の項目「参照元」はゲームデータの置いた所にできる', () => {
    const reference: PieceField = { ...TEXT_FIELD, kind: 'note', name: '参照元', value: SHEET_URL };
    const gameData = [{ name: 'プロフィール', groups: [{ name: '基本', fields: [TEXT_FIELD, reference] }] }];
    withPiece(contentsWith({ gameData }), (piece) => {
      const placed = DataElement.findElementByReference(piece.detailDataElement!, 'プロフィール/基本/参照元');
      expect([placed?.fieldType, placed?.value]).toEqual([DataElementFieldType.LONG_TEXT, SHEET_URL]);
      // 名前だけで探すと、同じ名前の欄が 2 つ以上あれば見つからないので、同じ欄が見つかればほかに「参照元」はない
      expect(DataElement.findElementByReference(piece.detailDataElement!, '参照元')).toBe(placed);
    });
  });

  it('アックスの組み立てを通しても文字の最大値のリソースは最大値を書かれたまま欄の値にする', () => {
    const max = ' 78';
    const hp: PieceField = {
      kind: 'resource',
      name: 'HP',
      settings: {},
      initial: { current: '', max: '' },
      value: { current: '30', max },
    };
    withPiece(contentsWith({ gameData: gameDataOf([hp]) }), (piece) => {
      const element = DataElement.findElementByReference(piece.detailDataElement!, '能力/基本/HP');
      expect([element?.value, element?.currentValue]).toEqual([max, '30']);
    });
  });
});
