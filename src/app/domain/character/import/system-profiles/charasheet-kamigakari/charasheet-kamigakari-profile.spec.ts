// 保管所の神我狩の取り込みの動きのテスト。
// 保管所の神我狩のシートの見分けと、取り込みから組み立てまで通したコマと、そのパレットの行を、
// アックスの本物の処理（参照、計算の項目、リソース操作、ダイス）で確かめる。
import { TestBed } from '@angular/core/testing';
import { GameCharacter } from '@axe/domain/character/game-character';
import { parseImportedCharacterJson } from '@axe/domain/character/import/character-import-format';
import { CHARASHEET_KAMIGAKARI_IMPORT } from '@axe/domain/character/import/system-profiles/charasheet-kamigakari/charasheet-kamigakari-profile';
import { KAMIGAKARI_PALETTE_ORDER } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-order';
import { heldWithinBounds } from '@axe/domain/character/status-accessor';
import { paletteRowsOf } from '@axe/domain/chat/palette-rows';
import { DataElementAttribute, DataElementFieldType } from '@axe/domain/data/data-element';
import { evaluateCalcElement } from '@axe/domain/data/data-element-calc-env';
import { drawsAsTable } from '@axe/domain/data/table-layout';
import {
  ARMS_TABLE_COLUMNS,
  CONNECTION_TABLE_COLUMNS,
  ITEM_TABLE_COLUMNS,
  kamigakariCharasheet,
  SKILL_TABLE_COLUMNS,
} from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';
import {
  currentOf,
  elementOf,
  findFieldOf,
  importSheetPiece,
  lineStartingWith,
  loadGameSystem,
  paletteLinesOf,
  referenceNamesOf,
  resultNumberOf,
  sendLine,
  setCurrent,
  withFixedDice,
  withImportedPiece,
} from '@axe/testing/sheet-import/imported-piece';
import { blockTextsOf } from '@axe/testing/sheet-import/palette-block-texts';
import { SheetData, withoutKeys, withTable, withValues } from '@axe/testing/sheet-import/sheet-changes';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';
import GameSystemClass from 'bcdice/lib/game_system';

/** 架空のシートの番号 1234567 の、保管所のシートの表示画面のアドレス */
const SHEET_URL = 'https://charasheet.vampire-blood.net/1234567';

/** 保管所から、架空のシートの番号 7654321 のデータを取ってきたアドレス */
const OTHER_DATA_URL = 'https://charasheet.vampire-blood.net/7654321.js';

/** 神我狩の取り込みだけがパレットに置く行 */
const KAMIGAKARI_ONLY_LINE = 'RT 霊紋消費の代償表';

// パレットの行を送る下準備（`sendLine`）は、送る処理を、アプリの部品の組から取り出して使う
beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
});

describe('取り込むシート（神我狩の仕様書「取り込むシート」）', () => {
  /** 見分けるシートの組。期待値は、見分けるかと、取り込んだ中間の形の形式とダイスボットとコマのパレットに神我狩の行があるかの組 */
  type RecognizedCase = { name: string; expected: [boolean, [string, string, boolean]]; params: [SheetData] };

  /** 見分けないシートの組。期待値は、見分けるかと、取り込んだ中間の形のパレットに神我狩の行があるか */
  type UnrecognizedCase = { name: string; expected: [boolean, boolean]; params: [SheetData] };

  /**
   * データを、保管所の神我狩の取り込みの記録の作り方で記録にし、神我狩のシートと見分けるかを見る。
   *
   * @param data 貼られたデータ
   * @returns 神我狩のシートと見分けるなら true
   */
  const recognizes = (data: SheetData) =>
    CHARASHEET_KAMIGAKARI_IMPORT.recognizes(CHARASHEET_KAMIGAKARI_IMPORT.recordOf(data, undefined));

  /**
   * データを神我狩のシートと見分けるかと、取り込みの入口で読んだ中間の形の形式とダイスボットと、
   * 取り込んだコマのパレットに神我狩の取り込みだけが置く行があるかを読む。
   *
   * @param data 貼られたデータ
   * @returns 見分けるかと、形式とダイスボットとパレットに神我狩の行があるかの組の組
   * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったとき
   */
  const recognitionAndImportOf = (data: SheetData) => {
    const imported = parseImportedCharacterJson(data);
    // フォーク元の汎用の取り込みもダイスボットを神我狩にするので、神我狩の取り込みを通ったかはパレットで見る
    const hasOwnLine = withImportedPiece(data, (piece) => paletteLinesOf(piece).includes(KAMIGAKARI_ONLY_LINE));
    return [recognizes(data), [imported?.sourceFormat, imported?.dicebot, hasOwnLine]];
  };

  /**
   * データを神我狩のシートと見分けるかと、取り込みの入口で読んだ中間の形のパレットに神我狩の取り込みだけが置く行があるかを読む。
   *
   * @param data 貼られたデータ
   * @returns 見分けるかと、パレットに神我狩の行があるかの組。中間の形がなければ行はない
   */
  const recognitionAndKamigakariImportOf = (data: SheetData) => [
    recognizes(data),
    parseImportedCharacterJson(data)?.commands.split('\n').includes(KAMIGAKARI_ONLY_LINE) ?? false,
  ];

  it.each<RecognizedCase>([
    { name: '土台のシート', expected: [true, ['charasheet', 'Kamigakari', true]], params: [kamigakariCharasheet()] },
  ])(
    '$name の、神我狩のシートとの見分けと、取り込んだ中間の形の形式とダイスボットとパレットの神我狩の行は $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = recognitionAndImportOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<RecognizedCase>([
    {
      name: 'システムの印だけのデータ',
      expected: [true, ['charasheet', 'Kamigakari', true]],
      params: [{ game: 'kmgkr' }],
    },
  ])(
    '$name の、神我狩のシートとの見分けと、取り込んだ中間の形の形式とダイスボットとパレットの神我狩の行は $expected（境界値）',
    ({ expected, params }) => {
      const actual = recognitionAndImportOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<RecognizedCase>([
    // 印のほかの項目は見ない
    {
      name: 'キャラクター名の項目のないシート',
      expected: [true, ['charasheet', 'Kamigakari', true]],
      params: [kamigakariCharasheet(withoutKeys('pc_name'))],
    },
  ])(
    '$name の、神我狩のシートとの見分けと、取り込んだ中間の形の形式とダイスボットとパレットの神我狩の行は $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = recognitionAndImportOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<RecognizedCase>([
    {
      name: '表の列の長さがそろわないシート',
      expected: [true, ['charasheet', 'Kamigakari', true]],
      params: [kamigakariCharasheet(withValues({ arms_hit: ['1'], skill_memo: [] }))],
    },
    {
      name: '表の列が配列でないシート',
      expected: [true, ['charasheet', 'Kamigakari', true]],
      params: [kamigakariCharasheet(withValues({ arms_name: '刀', skill_name: null, item_name: 3 }))],
    },
    {
      name: '武器の名前が変な値のシート',
      expected: [true, ['charasheet', 'Kamigakari', true]],
      params: [
        kamigakariCharasheet(
          withTable(ARMS_TABLE_COLUMNS, [
            ['toString', '1', '0', '1', '', '', '', '10', '7', ''],
            ['{刀}', '1', '0', '1', '', '', '', '9', '6', ''],
            ['刀/改\\二', '1', '0', '1', '', '', '', '8', '5', ''],
            ['　', '1', '0', '1', '', '', '', '8', '5', ''],
          ])
        ),
      ],
    },
    {
      name: '項目の値が null や数のシート',
      expected: [true, ['charasheet', 'Kamigakari', true]],
      params: [
        kamigakariCharasheet(withValues({ data_title: null, NP9: 30, money: null, shuzoku_type_id: 1, Level: null })),
      ],
    },
  ])(
    '$name の、神我狩のシートとの見分けと、取り込んだ中間の形の形式とダイスボットとパレットの神我狩の行は $expected（特殊ケース）',
    ({ expected, params }) => {
      const actual = recognitionAndImportOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<UnrecognizedCase>([
    // 「印が kmgkr と同じ」を破る、保管所のほかのゲームの印
    {
      name: '印がアリアンロッド2E の ara2 のシート',
      expected: [false, false],
      params: [kamigakariCharasheet(withValues({ game: 'ara2' }))],
    },
    // 文字種の外側。大文字を同じと見ない
    {
      name: '印が大文字の KMGKR のシート',
      expected: [false, false],
      params: [kamigakariCharasheet(withValues({ game: 'KMGKR' }))],
    },
    // 余分な文字。前後の空白を除かない
    {
      name: '印の前後に空白のあるシート',
      expected: [false, false],
      params: [kamigakariCharasheet(withValues({ game: ' kmgkr ' }))],
    },
    // 空の印
    {
      name: '印が空の文字のシート',
      expected: [false, false],
      params: [kamigakariCharasheet(withValues({ game: '' }))],
    },
    // 印の欠落
    { name: '印の項目のないシート', expected: [false, false], params: [kamigakariCharasheet(withoutKeys('game'))] },
  ])(
    '$name は定義の外で、神我狩のシートとの見分けと、取り込んだ中間の形のパレットに神我狩の行があるかは $expected（エラーケース）',
    ({ expected, params }) => {
      const actual = recognitionAndKamigakariImportOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('基本の項目（神我狩の仕様書「基本の項目」）', () => {
  it('ダイスボットは神我狩', () => {
    withImportedPiece(kamigakariCharasheet(), (piece) => {
      expect(piece.chatPalette?.dicebot).toBe('Kamigakari');
    });
  });

  /** 名前の組。引数はシートのキャラクター名 */
  type NameCase = { name?: string; expected: string; params: [string] };

  /**
   * キャラクター名を置き換えた土台のシートを取り込んだコマの名前を読み、コマを片付ける。
   *
   * @param name シートのキャラクター名
   * @returns コマの名前
   * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったとき
   */
  const pieceNameOf = (name: string) =>
    withImportedPiece(kamigakariCharasheet(withValues({ pc_name: name })), (piece) => piece.name);

  it.each<NameCase>([{ expected: '試しの神狩り', params: ['試しの神狩り'] }])(
    'キャラクター名が $params のシートのコマの名前は $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = pieceNameOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<NameCase>([{ expected: 'ＡＢＣ', params: ['ＡＢＣ'] }])(
    'キャラクター名が $params のシートのコマの名前は、シートの値を半角にせずに $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = pieceNameOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<NameCase>([
    // 題名はあっても使わない
    { name: 'キャラクター名が空の文字のシート', expected: 'インポートキャラクター', params: [''] },
  ])('$name のコマの名前は、初期値の $expected（特殊ケース）', ({ expected, params }) => {
    const actual = pieceNameOf(...params);
    expect(actual).toBe(expected);
  });

  it('シートのデータに色の項目があっても、中間の形の発言の色は空', () => {
    expect(parseImportedCharacterJson(kamigakariCharasheet(withValues({ color: '#ff0000' })))?.color).toBe('');
  });

  /** 参照元の組。期待値はプロフィールのグループ「基本」の最後の項目の名前と種別と値で、引数はシートの番号と取ってきたアドレス */
  type ReferenceCase = { name: string; expected: [string, string, string]; params: [unknown, string | undefined] };

  /**
   * シートの番号を置き換えた土台のシートを取り込んだコマの、プロフィールのグループ「基本」の最後の項目を読み、コマを片付ける。
   *
   * @param dataId シートの番号の項目の値
   * @param fetchedUrl 取ってきたアドレス。データを貼った時は undefined
   * @returns 最後の項目の名前と種別と値の組
   * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったときと、プロフィールのグループ「基本」がないとき
   */
  const lastProfileFieldOf = (dataId: unknown, fetchedUrl: string | undefined) => {
    const piece = importSheetPiece(kamigakariCharasheet(withValues({ data_id: dataId })), fetchedUrl);
    try {
      const fields = elementOf(piece, 'プロフィール/基本').children;
      const field = fields[fields.length - 1];
      return [field.name, field.fieldType, field.value];
    } finally {
      piece.destroy();
    }
  };

  it.each<ReferenceCase>([
    {
      name: 'シートの番号が 1234567 のデータを貼った時',
      expected: ['参照元', DataElementFieldType.LONG_TEXT, SHEET_URL],
      params: [1234567, undefined],
    },
  ])(
    '$name の、プロフィールのグループ「基本」の最後の項目の名前と種別と値は $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = lastProfileFieldOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<ReferenceCase>([
    // 参照元は取ってきたアドレスでなく、シートの番号から作る
    {
      name: 'シートの番号が 1234567 のデータを、ほかの番号のアドレスから取ってきた時',
      expected: ['参照元', DataElementFieldType.LONG_TEXT, SHEET_URL],
      params: [1234567, OTHER_DATA_URL],
    },
  ])(
    '$name の、プロフィールのグループ「基本」の最後の項目の名前と種別と値は $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = lastProfileFieldOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<ReferenceCase>([
    {
      name: 'シートの番号が文字の 1234567 のデータを貼った時',
      expected: ['参照元', DataElementFieldType.LONG_TEXT, SHEET_URL],
      params: ['1234567', undefined],
    },
    // シートの番号が空なら、参照元は初期値の空
    {
      name: 'シートの番号が空の文字のデータを貼った時',
      expected: ['参照元', DataElementFieldType.LONG_TEXT, ''],
      params: ['', undefined],
    },
  ])(
    '$name の、プロフィールのグループ「基本」の最後の項目の名前と種別と値は $expected（特殊ケース）',
    ({ expected, params }) => {
      const actual = lastProfileFieldOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('武器と所持品の名前の番号（神我狩の仕様書「武器と所持品の名前の番号」）', () => {
  /** 名前の番号の組。期待値はセクションのグループの名前の並びで、引数はセクションの名前と表の行の名前の並び */
  type NumberedCase = { expected: string[]; params: [string, string[]] };

  /**
   * 武器と盾の表と所持品の表の行の名前を、どちらも渡した名前の並びにしたシートを取り込み、
   * セクションのグループの名前を読み、コマを片付ける。名前のほかの列は空の文字にする。
   *
   * @param section セクションの名前
   * @param names 2 つの表のどちらにも使う行の名前（表の順）
   * @returns セクションのグループの名前の並び
   * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったときと、そのセクションがないか 2 つ以上あるとき
   */
  const groupNamesOf = (section: string, names: string[]) => {
    const rows = names.map((name) => [name]);
    const sheet = kamigakariCharasheet(withTable(ARMS_TABLE_COLUMNS, rows), withTable(ITEM_TABLE_COLUMNS, rows));
    return withImportedPiece(sheet, (piece) => elementOf(piece, section).children.map((group) => group.name));
  };

  // 2 つの表は同じ名前の並びを持つので、どちらも番号のない名前から始まれば、表ごとに別々の並びとして番号を付けている
  it.each<NumberedCase>([
    { expected: ['試しの剣', '試しの剣(2)', '試しの剣(3)'], params: ['武器', ['試しの剣', '試しの剣', '試しの剣']] },
    { expected: ['試しの剣', '試しの剣(2)', '試しの剣(3)'], params: ['所持品', ['試しの剣', '試しの剣', '試しの剣']] },
  ])('行の名前が $params のグループの名前は $expected（代表的な値）', ({ expected, params }) => {
    const actual = groupNamesOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<NumberedCase>([
    // 同じ名前かは半角にした名前で比べる
    { expected: ['HP薬', 'HP薬(2)'], params: ['所持品', ['ＨＰ薬', 'HP薬']] },
    // 名前の空の行は名前の並びに入らない
    { expected: ['試しの剣', '試しの剣(2)'], params: ['武器', ['試しの剣', '', '試しの剣']] },
    // 間に別の名前があっても、その名前の何番目かで番号を付ける
    { expected: ['試しの剣', '試しの盾', '試しの剣(2)'], params: ['武器', ['試しの剣', '試しの盾', '試しの剣']] },
  ])('行の名前が $params のグループの名前は $expected（間違えやすいケース）', ({ expected, params }) => {
    const actual = groupNamesOf(...params);
    expect(actual).toEqual(expected);
  });

  it('同じ名前の武器も、番号を付けたグループの名前の行で、それぞれの命中値で振れる', async () => {
    const sheet = kamigakariCharasheet(
      withTable(ARMS_TABLE_COLUMNS, [
        ['試しの剣', '1', '0', '1', '', '', '', '10', '7', ''],
        ['試しの剣', '1', '0', '1', '', '', '', '9', '6', ''],
      ])
    );
    const system = await loadGameSystem('Kamigakari');
    await withImportedPiece(sheet, async (piece) => {
      const hits = paletteLinesOf(piece).filter((line) => line.startsWith('2D6+{武器/'));
      const sent: string[] = [];
      for (const line of hits) sent.push((await sendLine(piece, line, system)).sent);
      expect(sent).toEqual(['2D6+10>=? 命中判定≪試しの剣≫', '2D6+9>=? 命中判定≪試しの剣(2)≫']);
    });
  });
});

describe('キャラクターシートのゲームデータ（神我狩の仕様書「キャラクターシートのゲームデータ」「武器のセクション」「特性とタレントのセクション」「所持品のセクション」「コネクションのセクション」）', () => {
  /** 《》、参照の印、操作の印、改行を含む文 */
  const WRITTEN = '《ファイアボルト》で{体力}点 :生命力-1 &恐怖 t:霊紋-1\r\n2 行目';

  it('書かれた値は、参照やパレットの書き方とぶつかる文字も、半角にするほかは加工せずにコマに載せる', () => {
    const sheet = kamigakariCharasheet(
      withTable(SKILL_TABLE_COLUMNS, [['試しの一撃', '攻撃', '', '', '', '', WRITTEN, '']]),
      withValues({ pc_making_memo: WRITTEN })
    );
    withImportedPiece(sheet, (piece) => {
      expect(String(elementOf(piece, '特性とタレント/基本/試しの一撃').value)).toBe(
        `≪試しの一撃≫\n[タイミング:攻撃]\n[効果]:${WRITTEN}`
      );
      expect(String(findFieldOf(piece, 'その他メモ')!.value)).toBe(WRITTEN);
    });
  });

  /** 表の描き方の組。期待値はアックスが表として描くかで、引数はセクションの名前 */
  type TableCase = { expected: boolean; params: [string] };

  /**
   * 土台のシートを取り込んだコマの、セクションをアックスが表として描くかを見て、コマを片付ける。
   *
   * @param section セクションの名前
   * @returns 表として描くなら true
   * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったときと、そのセクションがないか 2 つ以上あるとき
   */
  const drawsSectionAsTable = (section: string) =>
    withImportedPiece(kamigakariCharasheet(), (piece) => drawsAsTable(elementOf(piece, section)));

  it.each<TableCase>([
    { expected: true, params: ['武器'] },
    { expected: true, params: ['コネクション'] },
  ])('$params のセクションをアックスが表として描くかは $expected（代表的な値）', ({ expected, params }) => {
    const actual = drawsSectionAsTable(...params);
    expect(actual).toBe(expected);
  });

  it.each<TableCase>([
    // 特性とタレントは、グループ「基本」の長文の項目で、テーブル表示にしない
    { expected: false, params: ['特性とタレント'] },
    // 所持品は、行ごとのグループを持つが、テーブル表示にしない
    { expected: false, params: ['所持品'] },
  ])('$params のセクションをアックスが表として描くかは $expected（間違えやすいケース）', ({ expected, params }) => {
    const actual = drawsSectionAsTable(...params);
    expect(actual).toBe(expected);
  });
});

describe('リソースのセクション（神我狩の仕様書「リソースのセクション」）', () => {
  let piece: GameCharacter;
  beforeEach(() => (piece = importSheetPiece(kamigakariCharasheet())));
  afterEach(() => piece.destroy());

  it('グループ「基本」は、仕様書の表の順の項目を持ち、ポップアップ表示', () => {
    const basic = elementOf(piece, 'リソース/基本');
    expect(basic.children.map((field) => [field.name, field.fieldType])).toEqual([
      ['生命力', DataElementFieldType.RESOURCE],
      ['霊紋', DataElementFieldType.RESOURCE],
      ['感情', DataElementFieldType.RESOURCE],
      ['行動値', DataElementFieldType.NUMBER],
      ['移動力', DataElementFieldType.NUMBER],
      ['全力移動', DataElementFieldType.NUMBER],
      ['装甲', DataElementFieldType.NUMBER],
      ['結界', DataElementFieldType.NUMBER],
    ]);
    expect(basic.getAttribute(DataElementAttribute.POPUP)).toBe('true');
  });

  /** リソースの組。期待値は現在値と最大値と最小値ベースと増減でエフェクトの設定で、引数はリソースの名前 */
  type ResourceCase = { expected: [string, string, string, string]; params: [string] };

  /**
   * 土台のシートを取り込んだコマのリソースの、現在値と最大値と最小値ベースと増減でエフェクトの設定を読む。
   *
   * @param name リソースの名前
   * @returns 現在値と最大値と最小値ベースと増減でエフェクトの設定の組
   * @throws {Error} リソースが見つからないか、2 つ以上あるとき
   */
  const resourceOf = (name: string) => {
    const field = elementOf(piece, `リソース/基本/${name}`);
    return [
      String(field.currentValue),
      String(field.value),
      field.getAttribute(DataElementAttribute.MIN_BASE),
      field.getAttribute(DataElementAttribute.CHANGE_EFFECT),
    ];
  };

  it.each<ResourceCase>([
    // 生命力は、戦闘能力値の生命の 30
    { expected: ['30', '30', '0', 'true'], params: ['生命力'] },
    // 霊紋は、シートに値がなく、初期値の 22。最小値ベースはない
    { expected: ['22', '22', '', 'true'], params: ['霊紋'] },
    // 感情は、名前のあるコネクションの行の数の 1 と、初期値の最大値 7
    { expected: ['1', '7', '0', ''], params: ['感情'] },
  ])(
    '$params の現在値と最大値と最小値ベースと増減でエフェクトの設定は $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = resourceOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<{ expected: number; params: [string, number] }>([
    // 霊紋は最小値ベースがないので、0 より下の値をそのまま持つ
    { expected: -1, params: ['霊紋', -1] },
    { expected: -5, params: ['霊紋', -5] },
    // 生命力は最小値ベースの 0 で止まる
    { expected: 0, params: ['生命力', -1] },
  ])(
    '$params.0 の現在値を $params.1 にしようとすると、アックスは $expected に収める（境界値）',
    ({ expected, params }) => {
      const [name, value] = params;
      const actual = heldWithinBounds(elementOf(piece, `リソース/基本/${name}`), 'currentValue', value);
      expect(actual).toBe(expected);
    }
  );

  /** 移動の項目の組。期待値は単位と最小の設定で、引数は項目の名前 */
  type MovementCase = { expected: [string, string]; params: [string] };

  /**
   * 土台のシートを取り込んだコマの数値の項目の、単位と最小の設定を読む。
   *
   * @param name 項目の名前
   * @returns 単位と最小の設定の組
   * @throws {TypeError} 項目が見つからないか、2 つ以上あるとき
   */
  const unitAndMinOf = (name: string) => {
    const field = findFieldOf(piece, name)!;
    return [field.getAttribute(DataElementAttribute.UNIT), field.getAttribute(DataElementAttribute.MIN)];
  };

  it.each<MovementCase>([
    { expected: ['マス', '0'], params: ['移動力'] },
    { expected: ['マス', '0'], params: ['全力移動'] },
  ])('$params の単位と最小の設定は $expected（代表的な値）', ({ expected, params }) => {
    const actual = unitAndMinOf(...params);
    expect(actual).toEqual(expected);
  });

  /** 感情の組。期待値は感情の現在値と最大値で、引数はコネクションの表の行の名前の並び */
  type EmotionCase = { expected: [string, string]; params: [string[]] };

  /**
   * コネクションの表の行の名前を渡した名前の並びにしたシートを取り込み、感情の現在値と最大値を読み、コマを片付ける。
   *
   * @param names コネクションの表の行の名前（表の順）
   * @returns 感情の現在値と最大値の組
   * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったときと、感情が見つからないか 2 つ以上あるとき
   */
  const emotionsOf = (names: string[]) => {
    const sheet = kamigakariCharasheet(
      withTable(
        CONNECTION_TABLE_COLUMNS,
        names.map((name) => [name, '師弟'])
      )
    );
    return withImportedPiece(sheet, (other) => {
      const field = elementOf(other, 'リソース/基本/感情');
      return [String(field.currentValue), String(field.value)];
    });
  };

  it.each<EmotionCase>([{ expected: ['2', '7'], params: [['試しの師匠', '試しの友']] }])(
    'コネクションの行の名前が $params の感情の現在値と最大値は $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = emotionsOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<EmotionCase>([
    // 名前のある行がない
    { expected: ['0', '7'], params: [[]] },
    // 名前のある行が 1 つ
    { expected: ['1', '7'], params: [['試しの師匠']] },
  ])('コネクションの行の名前が $params の感情の現在値と最大値は $expected（境界値）', ({ expected, params }) => {
    const actual = emotionsOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<EmotionCase>([
    // 名前の空の行は数えない
    { expected: ['2', '7'], params: [['試しの師匠', '', '試しの友']] },
    // 同じ名前の行も 1 つずつ数える
    { expected: ['2', '7'], params: [['試しの師匠', '試しの師匠']] },
  ])(
    'コネクションの行の名前が $params の感情の現在値と最大値は $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = emotionsOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('能力値のセクション（神我狩の仕様書「能力値のセクション」）', () => {
  it('主能力値は、能力基本値の最大を出す計算の項目で、能力基本値を書き換えると変わる', () => {
    withImportedPiece(kamigakariCharasheet(), (piece) => {
      const field = findFieldOf(piece, '主能力値')!;
      expect(field.getAttribute(DataElementAttribute.FIELD_TYPE)).toBe(DataElementFieldType.CALC);
      expect(evaluateCalcElement(field)).toBe('9');
      findFieldOf(piece, '幸運基本値')!.value = 12;
      expect(evaluateCalcElement(field)).toBe('12');
    });
  });
});

describe('プロフィールのセクション（神我狩の仕様書「プロフィールのセクション」）', () => {
  /** 数値の項目の組。期待値は単位と最小の設定で、引数は項目の名前 */
  type NumberFieldCase = { expected: [string, string]; params: [string] };

  /**
   * 土台のシートを取り込んだコマの数値の項目の、単位と最小の設定を読み、コマを片付ける。
   *
   * @param name 項目の名前
   * @returns 単位と最小の設定の組
   * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったとき
   * @throws {TypeError} 項目が見つからないか、2 つ以上あるとき
   */
  const unitAndMinOf = (name: string) =>
    withImportedPiece(kamigakariCharasheet(), (piece) => {
      const field = findFieldOf(piece, name)!;
      return [field.getAttribute(DataElementAttribute.UNIT), field.getAttribute(DataElementAttribute.MIN)];
    });

  it.each<NumberFieldCase>([
    { expected: ['', '1'], params: ['レベル'] },
    { expected: ['G', ''], params: ['所持金'] },
  ])('$params の単位と最小の設定は $expected（代表的な値）', ({ expected, params }) => {
    const actual = unitAndMinOf(...params);
    expect(actual).toEqual(expected);
  });
});

describe('所持品のセクション（神我狩の仕様書「所持品のセクション」「武器と所持品の名前の番号」）', () => {
  /** 全角の英字を含む同じ名前の所持品を、個 2 で 2 つ持つシート */
  const sheet = () =>
    kamigakariCharasheet(
      withTable(ITEM_TABLE_COLUMNS, [
        ['ＨＰ薬', '2', ''],
        ['ＨＰ薬', '2', ''],
      ])
    );

  /** 個数の操作の組。期待値は送った後の個数で、引数はチャットに送る文と個数の項目の参照 */
  type CountCase = { expected: number; params: [string, string] };

  /**
   * 同じ名前の所持品を 2 つ持つシートを取り込んだコマとしてチャットに文を送り、個数の項目の値を読み、コマを片付ける。
   *
   * @param line チャットに送る文
   * @param path 個数の項目の参照
   * @returns 送った後の個数
   * @throws {Error} 神我狩のダイスの仕組みの読み込みに失敗したときと、個数の項目が見つからないか 2 つ以上あるとき（返す Promise が、その失敗で終わる）
   */
  const countAfter = (line: string, path: string) =>
    withImportedPiece(sheet(), async (piece) => {
      await sendLine(piece, line, await loadGameSystem('Kamigakari'));
      return Number(elementOf(piece, path).value);
    });

  it.each<CountCase>([
    { expected: 1, params: [':所持品/HP薬/個数-1LZ', '所持品/HP薬/個数'] },
    { expected: 5, params: [':HP薬(2)/個数+3', '所持品/HP薬(2)/個数'] },
  ])(
    'チャットに送る文と個数の項目が $params なら、送った後の個数は $expected（代表的な値）',
    async ({ expected, params }) => {
      const actual = await countAfter(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<CountCase>([
    // 最小 0 まで減らす
    { expected: 0, params: [':HP薬/個数-2', '所持品/HP薬/個数'] },
    // 最小 0 より下にならない
    { expected: 0, params: [':HP薬/個数-3', '所持品/HP薬/個数'] },
  ])(
    'チャットに送る文と個数の項目が $params なら、送った後の個数は $expected（境界値）',
    async ({ expected, params }) => {
      const actual = await countAfter(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<CountCase>([
    // チャットに全角で書いた名前も、半角にしたグループの名前に当たる
    { expected: 1, params: [':ＨＰ薬/個数-1', '所持品/HP薬/個数'] },
  ])(
    'チャットに送る文と個数の項目が $params なら、送った後の個数は $expected（間違えやすいケース）',
    async ({ expected, params }) => {
      const actual = await countAfter(...params);
      expect(actual).toBe(expected);
    }
  );

  it('名前に / がある所持品は、名前の / を \\/ と書くと、チャットの操作で個数を増減できる', async () => {
    await withImportedPiece(
      kamigakariCharasheet(withTable(ITEM_TABLE_COLUMNS, [['薬/草', '2', '']])),
      async (piece) => {
        await sendLine(piece, ':薬\\/草/個数-1', await loadGameSystem('Kamigakari'));
        expect(Number(elementOf(piece, '所持品/薬\\/草/個数').value)).toBe(1);
      }
    );
  });
});

describe('特性とタレントのセクション（神我狩の仕様書「特性とタレントのセクション」「特性とタレントの見出し」）', () => {
  it('名前のある特性とタレントは、グループ「基本」の行の名前の長文の項目になり、説明の行を送ると、項目の説明を段ごとに改行した文になる', async () => {
    const system = await loadGameSystem('Kamigakari');
    await withImportedPiece(kamigakariCharasheet(), async (piece) => {
      expect(elementOf(piece, '特性とタレント/基本').children.map((field) => [field.name, field.fieldType])).toEqual([
        ['試しの一撃', DataElementFieldType.LONG_TEXT],
        ['試しの守り', DataElementFieldType.LONG_TEXT],
      ]);
      const { sent } = await sendLine(piece, lineStartingWith(piece, '{特性とタレント/基本/試しの守り}'), system);
      expect(sent).toBe(
        '≪試しの守り≫[取得元:サブ]\n[タイミング:常時][距離:使用者][対象:使用者]\n[コスト:なし]\n[効果]:[装甲]に+1する。'
      );
    });
  });

  it('同じ名前の特性とタレントは、名前に番号を付けずに項目を並べ、どちらの説明の行も 2 つの項目に当たって読めないので、送った文は空', async () => {
    const sheet = kamigakariCharasheet(
      withTable(SKILL_TABLE_COLUMNS, [
        ['試しの技', '攻撃', '', '', '', '', '一つ目の効果。', ''],
        ['試しの技', '常時', '', '', '', '', '二つ目の効果。', ''],
      ])
    );
    const system = await loadGameSystem('Kamigakari');
    await withImportedPiece(sheet, async (piece) => {
      expect(elementOf(piece, '特性とタレント/基本').children.map((field) => field.name)).toEqual([
        '試しの技',
        '試しの技',
      ]);
      const lines = paletteLinesOf(piece).filter((line) => line === '{特性とタレント/基本/試しの技}');
      expect(lines).toHaveLength(2);
      for (const line of lines) {
        expect((await sendLine(piece, line, system)).sent).toBe('');
      }
    });
  });
});

describe('チャットパレット（神我狩の仕様書「チャットパレット」「攻撃の武器ごとの行」）', () => {
  it('すべての参照が、値のある項目に、ちょうど 1 つ当たる', () => {
    withImportedPiece(kamigakariCharasheet(), (piece) => {
      const names = [...new Set(paletteLinesOf(piece).flatMap(referenceNamesOf))];
      expect(names.length).toBeGreaterThan(0);
      for (const name of names) {
        const field = findFieldOf(piece, name);
        expect(field, name).not.toBeNull();
        const value = field!.isNumberResource ? field!.currentValue : field!.value;
        expect(String(value), name).not.toBe('');
      }
    });
  });

  /** 武器の行の組。期待値は武器のグループの項目を読むパレットの行で、引数は武器の名前 */
  type WeaponLinesCase = { expected: string[]; params: [string] };

  /**
   * 装備した肉弾/剣の武器を 1 つだけ持つシートを取り込み、武器のグループの項目を読むパレットの行を読み、コマを片付ける。
   *
   * @param name 武器の名前
   * @returns 武器のグループの項目を読むパレットの行（パレットの順）
   * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったとき
   */
  const weaponLinesOf = (name: string) =>
    withImportedPiece(
      kamigakariCharasheet(withTable(ARMS_TABLE_COLUMNS, [[name, '1', '0', '1', '', '', '', '10', '7', '']])),
      (piece) => paletteLinesOf(piece).filter((line) => line.includes('{武器/'))
    );

  it.each<WeaponLinesCase>([
    {
      expected: [
        '2D6+{武器/試しの剣/命中値}>=? 命中判定≪試しの剣≫',
        'C(*+{武器/試しの剣/ダメージ値}) 物理ダメージ≪試しの剣≫',
      ],
      params: ['試しの剣'],
    },
  ])('名前が $params の武器の行は $expected（代表的な値）', ({ expected, params }) => {
    const actual = weaponLinesOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<WeaponLinesCase>([
    // 全角の英字は、半角にして、参照の中にも ≪≫ の中にも使う
    {
      expected: ['2D6+{武器/ABC/命中値}>=? 命中判定≪ABC≫', 'C(*+{武器/ABC/ダメージ値}) 物理ダメージ≪ABC≫'],
      params: ['ＡＢＣ'],
    },
    // 参照の中の / は \/ と書き、≪≫ の中は名前のまま
    {
      expected: [
        '2D6+{武器/《刀》\\/改/命中値}>=? 命中判定≪《刀》/改≫',
        'C(*+{武器/《刀》\\/改/ダメージ値}) 物理ダメージ≪《刀》/改≫',
      ],
      params: ['《刀》/改'],
    },
    // 全角の空白は、半角にせずに残す
    {
      expected: [
        '2D6+{武器/試しの　刀/命中値}>=? 命中判定≪試しの　刀≫',
        'C(*+{武器/試しの　刀/ダメージ値}) 物理ダメージ≪試しの　刀≫',
      ],
      params: ['試しの　刀'],
    },
  ])('名前が $params の武器の行は $expected（間違えやすいケース）', ({ expected, params }) => {
    const actual = weaponLinesOf(...params);
    expect(actual).toEqual(expected);
  });

  it('名前に / がある武器の命中判定の行も、送ると武器のグループの命中値を読む', async () => {
    const sheet = kamigakariCharasheet(
      withTable(ARMS_TABLE_COLUMNS, [['《刀》/改', '1', '0', '1', '', '', '', '10', '7', '']])
    );
    const system = await loadGameSystem('Kamigakari');
    await withImportedPiece(sheet, async (piece) => {
      const { sent } = await sendLine(piece, lineStartingWith(piece, '2D6+{武器/《刀》\\/改/命中値}'), system);
      expect(sent).toBe('2D6+10>=? 命中判定≪《刀》/改≫');
    });
  });
});

describe('概要（神我狩の仕様書「概要」「判定の見出し」「受動判定の見出し」「能動判定の見出し」「リソース操作の見出し」「表の見出し」「バフ操作の見出し」）', () => {
  let piece: GameCharacter;
  let kamigakari: GameSystemClass;
  /** 目を 3、4 の順に出し、その後は 4 を出し続ける、新しいダイスの仕組み */
  const system = () => withFixedDice(kamigakari, [3, 4]);
  beforeEach(async () => {
    piece = importSheetPiece(kamigakariCharasheet());
    kamigakari = await loadGameSystem('Kamigakari');
  });
  afterEach(() => piece.destroy());

  it('判定と受動判定と能動判定の行は、どれも本物の神我狩のダイスで振られ、値を足した合計を出す', async () => {
    const checks = paletteLinesOf(piece).filter((line) => line.startsWith('2D6+'));
    // 判定 5、判定（目標値）5、受動判定 3、受動判定（目標値）3、能動判定 5（【命中】【発動】、攻撃の武器 2、両手攻撃）
    expect(checks.length).toBe(21);
    const rolls = new Map<string, string>();
    for (const line of checks) {
      const { roll } = await sendLine(piece, line, system(), 13);
      expect(roll, line).not.toBe('');
      rolls.set(line, roll);
    }
    // 目は 3 と 4、体力の判定値は 10
    expect(resultNumberOf(rolls.get(lineStartingWith(piece, '2D6+{体力}>=?'))!)).toBe('17');
  });

  it.each([
    ['2D6+{回避}>{目標値}', 15, '失敗'],
    ['2D6+{回避}>{目標値}', 14, '成功'],
    ['2D6+{体力}>={目標値}', 17, '成功'],
  ])('%s は、目標値 %i に対して %s（回避 8・体力 10、目は 3 と 4）', async (start, target, result) => {
    const { roll } = await sendLine(piece, lineStartingWith(piece, start), system(), target);
    expect(roll).toMatch(new RegExp(`${result}$`));
  });

  it.each([
    [':生命力-({目標値}-{装甲})LZ', 15, 19],
    [':生命力-({目標値}-{装甲})/2CLZ', 15, 24],
    [':生命力-({目標値}-{結界})LZ', 21, 11],
    [':生命力-({目標値}-{結界})/2CLZ', 21, 20],
    [':生命力-({目標値}-{結界})/4CLZ', 21, 25],
    [':生命力-({目標値}-{結界})/8CLZ', 21, 27],
    [':生命力-({目標値}-{装甲})LZ', 3, 30],
  ])(
    '%s は、目標値 %i で、生命力 30 を %i にする（装甲 4、結界 2、半減は切り上げ、防御が上回っても回復しない）',
    async (start, target, expected) => {
      await sendLine(piece, lineStartingWith(piece, start), system(), target);
      expect(currentOf(piece, '生命力')).toBe(expected);
    }
  );

  it('目標値を使わないダメージの適用の行は、( の後にダメージを書いて送る', async () => {
    const line = lineStartingWith(piece, ':生命力-(-{結界})/2CLZ');
    await sendLine(piece, line.replace('(-', '(21-'), system());
    expect(currentOf(piece, '生命力')).toBe(20);
  });

  it('物理超越は霊紋を D6 減らし、生命燃焼は霊紋を 2D6 減らして、生命力を生命燃焼時の生命力にする', async () => {
    await sendLine(piece, lineStartingWith(piece, ':霊紋-D6 '), system());
    expect(currentOf(piece, '霊紋')).toBe(19);
    setCurrent(piece, '生命力', 0);
    await sendLine(piece, lineStartingWith(piece, ':霊紋-2D6 :生命力='), system());
    expect(currentOf(piece, '霊紋')).toBe(12);
    expect(currentOf(piece, '生命力')).toBe(9);
  });

  it.each([
    // 目は 3、4 の順に出るので、D6 は 3、2D6 は 7 減らす
    [':霊紋-D6 ', 2, -1],
    [':霊紋-2D6 :生命力=', 6, -1],
    [':霊紋-2D6 概念破壊', 3, -4],
  ])('%s は、霊紋 %i を 0 で止めずに %i にする', async (start, current, expected) => {
    setCurrent(piece, '霊紋', current);
    await sendLine(piece, lineStartingWith(piece, start), system());
    expect(currentOf(piece, '霊紋')).toBe(expected);
  });

  it('霊力回復、上昇ランク、感情表、霊紋消費の代償表の行は、本物の神我狩のダイスで振られる', async () => {
    for (const start of ['4B6', '1D6', 'ET', 'RT']) {
      const { roll } = await sendLine(piece, lineStartingWith(piece, start), system());
      expect(roll, start).not.toBe('');
    }
  });

  it('ダメージの行は、書き換えずに送ると振られず、* の前にランク、後ろに目を書くと、ランク×目＋ダメージ値で計算する', async () => {
    const line = lineStartingWith(piece, 'C(*+{武器/試しの刀/ダメージ値})');
    expect((await sendLine(piece, line, system())).roll).toBe('');
    const { roll } = await sendLine(piece, line.replace('*', '2*5'), system());
    // ランク 2、目 5、試しの刀のダメージ値 7
    expect(resultNumberOf(roll)).toBe('17');
  });

  it('攻撃の武器の行は、武器のグループの項目を読むので、項目を書き換えると振り方も変わる', async () => {
    elementOf(piece, '武器/試しの刀/命中値').value = '12';
    const { sent } = await sendLine(piece, lineStartingWith(piece, '2D6+{武器/試しの刀/命中値}'), system());
    expect(sent).toBe('2D6+12>=? 命中判定≪試しの刀≫');
  });

  it('バフ操作の見出しの下は、空の行もそのまま、仕様書の行', () => {
    const blocks = blockTextsOf(piece.chatPalette!.getPalette().join('\n'), KAMIGAKARI_PALETTE_ORDER.paletteBlocks);
    expect(blocks['バフ操作']).toBe(
      [
        '&!バフ名/項目/+/量/R数 値を動かすバフ',
        '&バフ名/効果/R数 覚え書きのバフ',
        '&バフ名- バフを外す',
        '&*- バフをすべて外す',
        '',
        't&!バフ名/項目/+/量/R数 対象に値を動かすバフ',
        't&バフ名/効果/R数 対象に覚え書きのバフ',
        't&バフ名- 対象のバフを外す',
      ].join('\n')
    );
  });
});

describe('神我狩の特性とタレントの説明の行を送った文（仕様書「特性とタレントの見出し」「特性とタレントのセクション」）', () => {
  /** パレットの見出しのかたまりの見出しの名前 */
  const PALETTE_HEADINGS: readonly string[] = [
    '判定',
    '判定（目標値）',
    '受動判定',
    '受動判定（目標値）',
    '能動判定',
    'リソース操作',
    '特性とタレント',
    '表',
    'バフ操作',
  ];

  /** 特性とタレントの見出しの、タイミングのまとまりの名前（その他を除く） */
  const TIMING_GROUPS: readonly string[] = ['開始', '準備', '攻撃', '防御', '終了', '特殊', '常時'];

  /** 名前のない、効果の続きだけを書いた特性とタレントの表の行 */
  const NAMELESS_ROW: readonly string[] = ['', '', '', '', '', '', '（効果の続き）', ''];

  /** 当てる場合の名前、特性とタレントの表の 1 行（表の列の順）、その特性とタレントの説明の行を送った文 */
  const TALENT_CASES: readonly (readonly [string, readonly string[], string])[] = [
    [
      '全部の値があり、タイミングが開始の',
      ['試しの技', '開始', '自身', '自身', '霊紋2', '1/R', '試しの力を得る。', 'メイン'],
      '≪試しの技≫[取得元:メイン]\n[タイミング:開始][距離:自身][対象:自身]\n[コスト:霊紋2][制限:1/R]\n[効果]:試しの力を得る。',
    ],
    [
      '効果が空で、タイミングが開始の',
      ['試しの構え', '開始', '至近', '1体', '霊紋1', 'シーン1回', '', 'サブ'],
      '≪試しの構え≫[取得元:サブ]\n[タイミング:開始][距離:至近][対象:1体]\n[コスト:霊紋1][制限:シーン1回]',
    ],
    [
      '取得元と距離と制限が空で、タイミングが準備の',
      ['試しの備え', '準備', '', '自身', 'なし', '', '[装甲]に+1する。', ''],
      '≪試しの備え≫\n[タイミング:準備][対象:自身]\n[コスト:なし]\n[効果]:[装甲]に+1する。',
    ],
    [
      '全部の値があり、タイミングが攻撃の',
      ['試しの一撃', '攻撃', '武器', '単体', '霊紋1', '1/T', '[物D]に+2する。', 'メイン'],
      '≪試しの一撃≫[取得元:メイン]\n[タイミング:攻撃][距離:武器][対象:単体]\n[コスト:霊紋1][制限:1/T]\n[効果]:[物D]に+2する。',
    ],
    [
      '名前に / があり、タイミングが防御の',
      ['試しの守り/改', '防御', '自身', '自身', '霊紋1', '1/R', 'ダメージを-5する。', 'サブ'],
      '≪試しの守り/改≫[取得元:サブ]\n[タイミング:防御][距離:自身][対象:自身]\n[コスト:霊紋1][制限:1/R]\n[効果]:ダメージを-5する。',
    ],
    [
      '効果が 2 行あり、タイミングが終了の',
      ['試しの残心', '終了', '自身', '自身', 'なし', '1/S', '1 行目の効果。\r\n2 行目の効果。', 'メイン'],
      '≪試しの残心≫[取得元:メイン]\n[タイミング:終了][距離:自身][対象:自身]\n[コスト:なし][制限:1/S]\n[効果]:1 行目の効果。\r\n2 行目の効果。',
    ],
    [
      '名前に全角の英字があり、タイミングが特殊の',
      ['試しの奥義Ｘ', '特殊', '視界', '1体', '霊紋3', 'シナリオ1回', '試しの奥義を放つ。', 'メイン'],
      '≪試しの奥義X≫[取得元:メイン]\n[タイミング:特殊][距離:視界][対象:1体]\n[コスト:霊紋3][制限:シナリオ1回]\n[効果]:試しの奥義を放つ。',
    ],
    [
      '取得元とコストと制限が空で、タイミングが常時の',
      ['試しの心得', '常時', '自身', '自身', '', '', '[行動値]に+1する。', ''],
      '≪試しの心得≫\n[タイミング:常時][距離:自身][対象:自身]\n[効果]:[行動値]に+1する。',
    ],
    [
      '全部の値があり、タイミングがまとまりの名前のどれとも同じでない',
      ['試しの見切り', '判定直前', '自身', '自身', '霊紋1', '1/R', '達成値に+1する。', '種族'],
      '≪試しの見切り≫[取得元:種族]\n[タイミング:判定直前][距離:自身][対象:自身]\n[コスト:霊紋1][制限:1/R]\n[効果]:達成値に+1する。',
    ],
    [
      'タイミングと距離と対象が空の',
      ['試しの知恵', '', '', '', '霊紋2', '1/S', '試しの知恵を得る。', 'サブ'],
      '≪試しの知恵≫[取得元:サブ]\n[コスト:霊紋2][制限:1/S]\n[効果]:試しの知恵を得る。',
    ],
    ['名前のほかが全部空の', ['試しの名残', '', '', '', '', '', '', ''], '≪試しの名残≫'],
  ];

  /**
   * コマのパレットを、見出しのかたまりの見出しの行で区切り、渡した見出しの下の送れる行を取り出す。
   * かたまりの中の見出しの行と空の行は除く。
   *
   * @param piece コマ
   * @param heading 見出しのかたまりの見出しの名前
   * @returns 送れる行（パレットの順）。その見出しがなければ空
   * @throws {TypeError} コマにチャットパレットがないとき
   */
  const blockLinesOf = (piece: GameCharacter, heading: string): string[] => {
    const blocks = blockTextsOf(piece.chatPalette!.getPalette().join('\n'), PALETTE_HEADINGS);
    return paletteRowsOf((blocks[heading] ?? '').split('\n'))
      .filter((row) => row.kind === 'command')
      .map((row) => row.text);
  };

  /**
   * パレットの行を、コマとして、パレットの画面と同じ入口で、1 行ずつ順に送る。
   *
   * @param piece 発言するコマ
   * @param lines パレットの行
   * @returns チャットに出た、送った文（送った順）
   * @throws {Error} 神我狩のダイスの仕組みの読み込みに失敗したとき（返す Promise が、その失敗で終わる）
   */
  const sentTextsOf = async (piece: GameCharacter, lines: readonly string[]): Promise<string[]> => {
    const system = await loadGameSystem('Kamigakari');
    const sent: string[] = [];
    for (const line of lines) sent.push((await sendLine(piece, line, system)).sent);
    return sent;
  };

  it.each(TALENT_CASES)('%s特性とタレントは、説明の行を送ると仕様書の形の文になる', async (_, row, text) => {
    const sheet = kamigakariCharasheet(withTable(SKILL_TABLE_COLUMNS, [row]));
    await withImportedPiece(sheet, async (piece) => {
      expect(await sentTextsOf(piece, blockLinesOf(piece, '特性とタレント'))).toEqual([text]);
    });
  });

  it('名前のない行を混ぜた 1 枚のシートでも、説明の行を全部送った文の集まりは、名前のある行ごとの仕様書の形の文の集まりとちょうど同じ', async () => {
    const [first, ...rest] = TALENT_CASES.map(([, row]) => row);
    const sheet = kamigakariCharasheet(withTable(SKILL_TABLE_COLUMNS, [first, NAMELESS_ROW, ...rest]));
    await withImportedPiece(sheet, async (piece) => {
      const sent = await sentTextsOf(piece, blockLinesOf(piece, '特性とタレント'));
      // 行の並びはタイミングのまとまりで変わるので、並びを問わずに比べる
      expect(sent.sort()).toEqual(TALENT_CASES.map(([, , text]) => text).sort());
    });
  });

  it('当てる特性とタレントのタイミングは、まとまりの名前の全部と、どの名前とも同じでない値と、空の値を含む', () => {
    const timings = TALENT_CASES.map(([, row]) => row[SKILL_TABLE_COLUMNS.indexOf('skill_timing')]);
    expect(timings).toEqual(expect.arrayContaining([...TIMING_GROUPS, '']));
    const others = timings.filter((timing) => timing !== '' && !TIMING_GROUPS.includes(timing));
    expect(others.length).toBeGreaterThan(0);
  });
});
