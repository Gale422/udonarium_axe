// 倉庫のサタスペの取り込みの動きのテスト。
// 倉庫のサタスペのシートの見分けと、取り込みから組み立てまで通したコマと、そのパレットの行を、
// アックスの本物の処理（参照、計算の欄、リソース操作、ダイス）で確かめる。
import { TestBed } from '@angular/core/testing';
import { GameCharacter } from '@axe/domain/character/game-character';
import { AppspotRecord } from '@axe/domain/character/import/appspot-record';
import { parseImportedCharacterJson } from '@axe/domain/character/import/character-import-format';
import { APPSPOT_SATASUPE_IMPORT } from '@axe/domain/character/import/system-profiles/appspot-satasupe/appspot-satasupe-profile';
import { DataElementAttribute, DataElementFieldType } from '@axe/domain/data/data-element';
import { evaluateCalcElement } from '@axe/domain/data/data-element-calc-env';
import { drawsAsTable } from '@axe/domain/data/table-layout';
import { satasupeSheet } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import {
  currentOf,
  elementOf,
  filledLineOf,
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
import { withoutValueAt, withValueAt } from '@axe/testing/sheet-import/sheet-changes';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';
import GameSystemClass from 'bcdice/lib/game_system';

/** 倉庫から、架空の鍵 test0001 のサタスペのシートのデータを取ってきたアドレス */
const DATA_URL = 'https://character-sheets.appspot.com/satasupe/display?ajax=1&base64Image=1&key=test0001';

/** 倉庫から、システム名がほかのシステムのアドレスで、架空の鍵 test0001 のシートのデータを取ってきたアドレス */
const OTHER_SYSTEM_DATA_URL = 'https://character-sheets.appspot.com/dx3/display?ajax=1&base64Image=1&key=test0001';

/** 架空の鍵 test0001 の、倉庫のサタスペのシートのアドレス */
const SHEET_URL = 'https://character-sheets.appspot.com/satasupe/edit.html?key=test0001';

// パレットの行を送る下準備（`sendLine`）は、送る処理を、アプリの部品の組から取り出して使う
beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
});

describe('取り込むシート（サタスペの仕様書「取り込むシート」）', () => {
  /** 見分けるシートの組。期待値は、見分けるかと、取り込んだ中間の形の取り込み元の形式とダイスボットの組 */
  type RecognizedCase = { name: string; expected: [boolean, [string, string]]; params: [unknown] };

  /** 見分けないデータの組。期待値は、見分けるかと、取り込んだ中間の形のダイスボットがサタスペか */
  type UnrecognizedCase = { name: string; expected: [boolean, boolean]; params: [unknown] };

  /**
   * データをサタスペのシートと見分けるかと、取り込みの入口で読んだ中間の形の取り込み元の形式とダイスボットを読む。
   *
   * @param data 貼られたデータ
   * @returns 見分けるかと、取り込み元の形式とダイスボットの組の組。中間の形がなければ形式とダイスボットは undefined
   */
  const recognitionAndImportOf = (data: unknown) => {
    const imported = parseImportedCharacterJson(data);
    return [APPSPOT_SATASUPE_IMPORT.recognizes(new AppspotRecord(data)), [imported?.sourceFormat, imported?.dicebot]];
  };

  /**
   * データをサタスペのシートと見分けるかと、取り込みの入口で読んだ中間の形のダイスボットがサタスペかを読む。
   *
   * @param data 貼られたデータ
   * @returns 見分けるかと、ダイスボットがサタスペかの組
   */
  const recognitionAndSatasupeOf = (data: unknown) => [
    APPSPOT_SATASUPE_IMPORT.recognizes(new AppspotRecord(data)),
    parseImportedCharacterJson(data)?.dicebot === 'Satasupe',
  ];

  it.each<RecognizedCase>([
    { name: '土台のシート', expected: [true, ['appspot', 'Satasupe']], params: [satasupeSheet()] },
  ])(
    '$name の、サタスペのシートとの見分けと、取り込んだ中間の形の形式とダイスボットは $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = recognitionAndImportOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<RecognizedCase>([
    {
      name: '天分値とサイフの項目だけのデータ',
      expected: [true, ['appspot', 'Satasupe']],
      params: [{ base: { gift: null }, cond: { wallet: null } }],
    },
  ])(
    '$name の、サタスペのシートとの見分けと、取り込んだ中間の形の形式とダイスボットは $expected（境界値）',
    ({ expected, params }) => {
      const actual = recognitionAndImportOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<RecognizedCase>([
    {
      name: '天分値が null のシート',
      expected: [true, ['appspot', 'Satasupe']],
      params: [satasupeSheet(withValueAt('base.gift', null))],
    },
    {
      name: 'サイフが null のシート',
      expected: [true, ['appspot', 'Satasupe']],
      params: [satasupeSheet(withValueAt('cond.wallet', null))],
    },
  ])(
    '$name の、サタスペのシートとの見分けと、取り込んだ中間の形の形式とダイスボットは $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = recognitionAndImportOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<RecognizedCase>([
    {
      name: '天分値が文字「4」のシート',
      expected: [true, ['appspot', 'Satasupe']],
      params: [satasupeSheet(withValueAt('base.gift', '4'))],
    },
    {
      name: 'サイフが配列のシート',
      expected: [true, ['appspot', 'Satasupe']],
      params: [satasupeSheet(withValueAt('cond.wallet', ['0']))],
    },
  ])(
    '$name の、サタスペのシートとの見分けと、取り込んだ中間の形の形式とダイスボットは $expected（特殊ケース）',
    ({ expected, params }) => {
      const actual = recognitionAndImportOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<UnrecognizedCase>([
    // 「天分値の項目がある」を破る
    {
      name: '天分値の項目のないシート',
      expected: [false, false],
      params: [satasupeSheet(withoutValueAt('base.gift'))],
    },
    // 「サイフの項目がある」を破る
    {
      name: 'サイフの項目のないシート',
      expected: [false, false],
      params: [satasupeSheet(withoutValueAt('cond.wallet'))],
    },
    // 「天分値の項目がある」と「サイフの項目がある」をどちらも破る、種類の違うデータ
    {
      name: '倉庫のほかのシステムのデータ',
      expected: [false, false],
      params: [{ base: { name: '架空の人' }, baseAbility: { a: { total: '3' } } }],
    },
  ])(
    '$name は定義の外で、サタスペのシートとの見分けと、取り込んだ中間の形のダイスボットがサタスペかは $expected（エラーケース）',
    ({ expected, params }) => {
      const actual = recognitionAndSatasupeOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it('アドレスのシステム名がほかのシステムでも、データの中身で見分ける', () => {
    expect(parseImportedCharacterJson(satasupeSheet(), 'dx3')?.dicebot).toBe('Satasupe');
  });
});

describe('基本の項目（サタスペの仕様書「基本の項目」）', () => {
  it('ダイスボットはサタスペ', () => {
    withImportedPiece(satasupeSheet(), (piece) => {
      expect(piece.chatPalette?.dicebot).toBe('Satasupe');
    });
  });

  /** 名前の組。引数はシートの名前 */
  type NameCase = { expected: string; params: [string] };

  /**
   * 名前を置き換えた土台のシートを取り込んだコマの名前を読み、コマを片付ける。
   *
   * @param name シートの名前
   * @returns コマの名前
   * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったとき
   */
  const pieceNameOf = (name: string) =>
    withImportedPiece(satasupeSheet(withValueAt('base.name', name)), (piece) => piece.name);

  it.each<NameCase>([{ expected: '架空の運び屋', params: ['架空の運び屋'] }])(
    '名前が $params のシートのコマの名前は $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = pieceNameOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<NameCase>([{ expected: 'ＡＢＣ', params: ['ＡＢＣ'] }])(
    '名前が $params のシートのコマの名前は、シートの値を半角にせずに $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = pieceNameOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it('シートのデータに色の項目があっても、中間の形の発言の色は空', () => {
    expect(parseImportedCharacterJson(satasupeSheet(withValueAt('color', '#ff0000')))?.color).toBe('');
  });

  /** 参照元の組。期待値はプロフィールのグループ「基本」の最後の項目の名前と種別と値で、引数は取ってきたアドレス */
  type ReferenceCase = { name?: string; expected: [string, string, string]; params: [string | undefined] };

  /**
   * 土台のシートを取り込んだコマの、プロフィールのグループ「基本」の最後の項目を読み、コマを片付ける。
   *
   * @param fetchedUrl 取ってきたアドレス。データを貼った時は undefined
   * @returns 最後の項目の名前と種別と値の組
   * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったときと、プロフィールのグループ「基本」がないとき
   */
  const lastProfileFieldOf = (fetchedUrl: string | undefined) => {
    const piece = importSheetPiece(satasupeSheet(), fetchedUrl);
    try {
      const fields = elementOf(piece, 'プロフィール/基本').children;
      const field = fields[fields.length - 1];
      return [field.name, field.fieldType, field.value];
    } finally {
      piece.destroy();
    }
  };

  it.each<ReferenceCase>([{ expected: ['参照元', DataElementFieldType.LONG_TEXT, SHEET_URL], params: [DATA_URL] }])(
    '倉庫のサタスペのデータのアドレス $params を取ってきた時の、プロフィールのグループ「基本」の最後の項目の名前と種別と値は $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = lastProfileFieldOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<ReferenceCase>([
    { expected: ['参照元', DataElementFieldType.LONG_TEXT, SHEET_URL], params: [OTHER_SYSTEM_DATA_URL] },
  ])(
    'システム名がほかのシステムの、倉庫のデータのアドレス $params を取ってきた時の、プロフィールのグループ「基本」の最後の項目の名前と種別と値は $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = lastProfileFieldOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<ReferenceCase>([
    { name: 'データを貼った時', expected: ['参照元', DataElementFieldType.LONG_TEXT, ''], params: [undefined] },
  ])(
    '$name の、プロフィールのグループ「基本」の最後の項目の名前と種別と値は $expected（特殊ケース）',
    ({ expected, params }) => {
      const actual = lastProfileFieldOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('キャラクターシートのゲームデータ（サタスペの仕様書「キャラクターシートのゲームデータ」）', () => {
  it('書かれた値は、参照やパレットの書き方とぶつかる文字も、半角にするほかは加工せずにコマに載せる', () => {
    const piece = importSheetPiece(
      satasupeSheet(
        withValueAt('weapons', [{ name: '《銃》{x}', aim: '7', notes: '1行目\n2行目' }]),
        withValueAt('karma', [{ name: ':カルマ&', talent: { name: 'ＡＢＣ', effect: '{効果}' } }])
      )
    );
    try {
      expect(findFieldOf(piece, '武器/《銃》{x}/特殊機能')?.value).toBe('1行目\n2行目');
      expect(elementOf(piece, 'カルマ').children[0].name).toBe(':カルマ&');
      expect(elementOf(piece, 'カルマ').children[0].children[0].value).toBe('ABC\n効果:{効果}');
    } finally {
      piece.destroy();
    }
  });
});

describe('リソースのセクション（サタスペの仕様書「リソースのセクション」「装備品のセクション」「武器のセクション」）', () => {
  let piece: GameCharacter;
  beforeEach(() => (piece = importSheetPiece(satasupeSheet())));
  afterEach(() => piece.destroy());

  it('肉体点・精神点・サイフは、最小値 0 のリソースで、オーバーリソースを付けない。肉体点と精神点は増減でエフェクトを出せる', () => {
    for (const name of ['肉体点', '精神点', 'サイフ']) {
      const field = findFieldOf(piece, name)!;
      expect(field.fieldType, name).toBe(DataElementFieldType.RESOURCE);
      expect(field.getAttribute(DataElementAttribute.MIN_BASE), name).toBe('0');
      expect(field.getAttribute(DataElementAttribute.OVER_RESOURCE), name).toBe('');
    }
    expect(findFieldOf(piece, '肉体点')!.getAttribute(DataElementAttribute.CHANGE_EFFECT)).toBe('true');
    expect(findFieldOf(piece, '精神点')!.getAttribute(DataElementAttribute.CHANGE_EFFECT)).toBe('true');
    expect(findFieldOf(piece, 'サイフ')!.getAttribute(DataElementAttribute.CHANGE_EFFECT)).toBe('');
  });

  it.each([
    ['肉体点', '10', '10'],
    ['精神点', '10', '10'],
    ['サイフ', '4', '4'],
  ])(
    '状態値のマスに印のあるシートでも、%s は現在値 %s・最大値 %s（肉体点と精神点は初期値の 10、サイフは生活の値）',
    (name, current, max) => {
      const marked = importSheetPiece(
        satasupeSheet(
          withValueAt('base.abl.life.value', '4'),
          withValueAt('cond.body.value', '3'),
          withValueAt('cond.mental.value', '5'),
          withValueAt('cond.wallet.value', '1')
        )
      );
      try {
        const field = elementOf(marked, `リソース/基本/${name}`);
        expect([String(field.currentValue), String(field.value)]).toEqual([current, max]);
      } finally {
        marked.destroy();
      }
    }
  );

  it('リソースのグループ「基本」はポップアップ表示、装備限界は単位「枠」', () => {
    expect(elementOf(piece, 'リソース/基本').getAttribute(DataElementAttribute.POPUP)).toBe('true');
    expect(findFieldOf(piece, '装備限界')!.getAttribute(DataElementAttribute.UNIT)).toBe('枠');
  });

  it('武器のセクションは、アックスが表として描く', () => {
    expect(drawsAsTable(elementOf(piece, '武器'))).toBe(true);
  });

  /** 重傷の組。期待値は肉体重傷と精神重傷の組で、引数は肉体点と精神点の今の値 */
  type InjuryCase = { expected: [string, string]; params: [number] };

  /**
   * 取り込んだコマの肉体点と精神点の今の値を変え、肉体重傷と精神重傷を計算する。
   *
   * @param current 肉体点と精神点の新しい今の値
   * @returns 肉体重傷と精神重傷の組
   * @throws {Error} 肉体点か精神点が見つからないか、2 つ以上あるとき
   * @throws {TypeError} 肉体重傷か精神重傷の項目がないとき
   */
  const injuriesAt = (current: number) => {
    setCurrent(piece, '肉体点', current);
    setCurrent(piece, '精神点', current);
    return ['肉体重傷', '精神重傷'].map((name) => evaluateCalcElement(findFieldOf(piece, name)!));
  };

  it.each<InjuryCase>([
    { expected: ['0', '0'], params: [10] },
    { expected: ['1', '1'], params: [1] },
  ])('今の値を $params に変えると、肉体重傷と精神重傷は $expected（代表的な値）', ({ expected, params }) => {
    const actual = injuriesAt(...params);
    expect(actual).toEqual(expected);
  });

  it.each<InjuryCase>([
    // 重傷になる閾値のすぐ上
    { expected: ['0', '0'], params: [6] },
    // 重傷になる閾値
    { expected: ['1', '1'], params: [5] },
    // 最小値
    { expected: ['1', '1'], params: [0] },
  ])('今の値を $params に変えると、肉体重傷と精神重傷は $expected（境界値）', ({ expected, params }) => {
    const actual = injuriesAt(...params);
    expect(actual).toEqual(expected);
  });

  it('肉体重傷と精神重傷は、それぞれの点だけから決まる', () => {
    setCurrent(piece, '肉体点', 5);
    setCurrent(piece, '精神点', 10);
    expect(evaluateCalcElement(findFieldOf(piece, '肉体重傷')!)).toBe('1');
    expect(evaluateCalcElement(findFieldOf(piece, '精神重傷')!)).toBe('0');
  });
});

describe('乗物のセクション（サタスペの仕様書「乗物のセクション」）', () => {
  /**
   * 積んだ物のない乗物を 1 つだけ持つシートを取り込んだコマの、乗物のグループの中のグループの名前を読み、コマを片付ける。
   *
   * @param burden 乗物の荷物
   * @returns 乗物のグループの中のグループの名前の並び
   * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったときと、乗物のグループがないとき
   */
  const vehicleGroupNamesOf = (burden: string) => {
    const sheet = satasupeSheet(
      withValueAt('vehicles', [{ name: '試しの車', speed: '2', frame: '3', burden, notes: null }]),
      withValueAt('outfits', [])
    );
    return withImportedPiece(sheet, (piece) => elementOf(piece, '乗物/試しの車').children.map((child) => child.name));
  };

  it.each<{ expected: string[]; params: [string] }>([
    // 枠のないグループ「荷物」は作らない
    { expected: ['基本'], params: ['0'] },
    // 枠が 1 つのグループ「荷物」を作る
    { expected: ['基本', '荷物'], params: ['1'] },
  ])('積んだ物のない、荷物 $params の乗物のグループの中のグループは $expected（境界値）', ({ expected, params }) => {
    const actual = vehicleGroupNamesOf(...params);
    expect(actual).toEqual(expected);
  });
});

describe('チャットパレット（サタスペの仕様書「チャットパレット」「判定の見出し」「変数の見出し」）', () => {
  let piece: GameCharacter;
  beforeEach(() => (piece = importSheetPiece(satasupeSheet())));
  afterEach(() => piece.destroy());

  it('すべての参照が、値のある項目か、パレットの変数に、ちょうど 1 つ当たる', () => {
    const variables = piece.chatPalette!.paletteVariables.map((variable) => variable.name);
    const names = [...new Set(paletteLinesOf(piece).flatMap(referenceNamesOf))];
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      expect(findFieldOf(piece, name) !== null || variables.includes(name), name).toBe(true);
    }
    expect(variables).toEqual(['重傷']);
  });

  /** 判定の行の組。期待値は参照を埋めた犯罪判定の行で、引数は肉体点と精神点の今の値 */
  type CheckLineCase = { expected: string; params: [number, number] };

  /**
   * 取り込んだコマの肉体点と精神点の今の値を変え、犯罪判定の行の参照を埋める。
   *
   * @param body 肉体点の新しい今の値
   * @param mental 精神点の新しい今の値
   * @returns 参照を埋めた犯罪判定の行
   * @throws {Error} 肉体点か精神点が見つからないか 2 つ以上あるときと、犯罪判定の行がないか 2 つ以上あるとき
   */
  const crimeCheckLineAt = (body: number, mental: number) => {
    setCurrent(piece, '肉体点', body);
    setCurrent(piece, '精神点', mental);
    return filledLineOf(piece, lineStartingWith(piece, '({犯罪}'));
  };

  it.each<CheckLineCase>([
    // 重傷がない
    { expected: '(3-0-0+0)R>=5[,1,13] 犯罪判定', params: [10, 10] },
    // 肉体と精神の重傷がある
    { expected: '(3-1-1+0)R>=5[,1,13] 犯罪判定', params: [5, 5] },
  ])(
    '肉体点と精神点が $params なら、変数「重傷」が重傷の計算の欄を読み、判定の行は $expected になる（代表的な値）',
    ({ expected, params }) => {
      const actual = crimeCheckLineAt(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<CheckLineCase>([
    // 肉体の重傷だけがある
    { expected: '(3-1-0+0)R>=5[,1,13] 犯罪判定', params: [5, 10] },
    // 精神の重傷だけがある
    { expected: '(3-0-1+0)R>=5[,1,13] 犯罪判定', params: [10, 5] },
  ])(
    '肉体点と精神点が $params なら、変数「重傷」が重傷の計算の欄を読み、判定の行は $expected になる（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = crimeCheckLineAt(...params);
      expect(actual).toBe(expected);
    }
  );

  it('武器の名称と値の全角の英数字と記号は、半角にして、グループの名前と項目の値と行に使う', () => {
    const sheet = satasupeSheet(
      withValueAt('weapons', [
        { place: null, name: 'ＡＢＣ', aim: '７', damage: '＋５', range: '射撃', notes: '必殺１２' },
      ])
    );
    withImportedPiece(sheet, (other) => {
      expect(elementOf(other, '武器').children.map((child) => child.name)).toEqual(['ABC']);
      expect(String(findFieldOf(other, '武器/ABC/命中')!.value)).toBe('7');
      expect(String(findFieldOf(other, '武器/ABC/必殺')!.value)).toBe('12');
      expect(String(findFieldOf(other, '武器/ABC/特殊機能')!.value)).toBe('必殺12');
      expect(paletteLinesOf(other).filter((line) => line.includes('≪ABC≫'))).toEqual([
        '({攻撃力}{重傷}+0)R>={武器/ABC/命中}[,{ファンブル率},{武器/ABC/必殺}] ≪ABC≫命中判定（射撃・必殺12）',
        '({攻撃力}{重傷}+0)R>={武器/ABC/命中}[,{ファンブル率},{武器/ABC/必殺}S] ≪ABC≫命中判定（射撃・必殺12）必殺で止める',
        'C({武器/ABC/ダメージ}) ≪ABC≫ダメージ',
      ]);
    });
  });

  it('全角の空白は、欄の名前と参照の中と射程では半角にせずに残し、≪≫ の中ではアックスの取り込みが行に書く名前の形になる', () => {
    const sheet = satasupeSheet(
      withValueAt('weapons', [
        { place: null, name: '試しの　銃', aim: '7', damage: null, range: '射　撃', notes: null },
      ])
    );
    withImportedPiece(sheet, (other) => {
      expect(elementOf(other, '武器').children.map((child) => child.name)).toEqual(['試しの　銃']);
      expect(paletteLinesOf(other)).toContain(
        '({攻撃力}{重傷}+0)R>={武器/試しの　銃/命中}[,{ファンブル率},13] ≪試しの 銃≫命中判定（射　撃）'
      );
    });
  });
});

describe('概要（サタスペの仕様書「概要」「名称の改行と番号」「判定の見出し」「攻撃の見出し」「命中判定の行」「ダメージの行」「表の見出し」）', () => {
  let piece: GameCharacter;
  let system: GameSystemClass;
  beforeEach(async () => {
    piece = importSheetPiece(satasupeSheet());
    system = withFixedDice(await loadGameSystem('Satasupe'), [3]);
  });
  afterEach(() => piece.destroy());

  it('判定の行は、どれも本物のサタスペのダイスで振られ、重傷がなければ能力値の数だけ振る', async () => {
    // 環境値と天分値の 7 行、ダイス数の雛形、お酒の肉体判定、武器 3 つの命中判定（必殺のある拳銃は 2 行）、命中判定の雛形
    const checks = paletteLinesOf(piece).filter((line) => /^\(.*\)R>=/.test(line));
    expect(checks.length).toBe(14);
    for (const line of checks) {
      const { roll } = await sendLine(piece, line, system);
      expect(roll, line).toContain('成功度');
    }
    // 目はどれも 3 で、2D6 は 6。犯罪 3 なら 3 回振り、難易度 5 に 3 回とも届く
    const { roll } = await sendLine(piece, lineStartingWith(piece, '({犯罪}'), system);
    expect(roll).toMatch(/成功度3$/);
  });

  it('重傷があると、判定のダイスが 1 つずつ減る', async () => {
    setCurrent(piece, '肉体点', 5);
    setCurrent(piece, '精神点', 4);
    const { roll } = await sendLine(piece, lineStartingWith(piece, '({教養}'), system);
    // 教養 4 から、肉体と精神の重傷で 2 つ減って、2 回
    expect(roll).toMatch(/成功度2$/);
  });

  it('性業値判定は、性業値で振る', async () => {
    const { sent, roll } = await sendLine(piece, lineStartingWith(piece, 'SR{性業値}'), system);
    expect(sent).toBe('SR7 性業値判定');
    expect(roll).toContain('〔性業値〕7');
  });

  it('命中判定は、武器の表の命中を難易度に、攻撃力のダイスで振り、ダメージは計算の行で、表のダメージの式の破壊力まで読む', async () => {
    const hit = await sendLine(piece, lineStartingWith(piece, '({攻撃力}{重傷}+0)R>={武器/架空のバット/命中}'), system);
    expect(hit.sent).toBe('(4-0-0+0)R>=8[,1,13] ≪架空のバット≫命中判定（格闘）');
    expect(hit.roll).toContain('難易度8');
    const damage = await sendLine(piece, lineStartingWith(piece, 'C({武器/架空のバット/ダメージ})'), system);
    expect(damage.sent).toBe('C(+2+1) ≪架空のバット≫ダメージ');
    expect(resultNumberOf(damage.roll)).toBe('3');
  });

  it('ダメージの行の ( の後に成功度を書き足すと、成功度を足して計算する', async () => {
    const line = lineStartingWith(piece, 'C({武器/架空の拳銃/ダメージ})');
    const { roll } = await sendLine(piece, line.replace('C(', 'C(2'), system);
    expect(resultNumberOf(roll)).toBe('7');
  });

  it('攻撃の行は、置き場所（身に着けている・乗物・アジト）によらず、全部の武器で作り、雛形の命中判定とダメージも振れる', async () => {
    const hits = paletteLinesOf(piece).filter((line) => line.startsWith('({攻撃力}'));
    const sent = [];
    for (const line of hits) sent.push((await sendLine(piece, line, system)).sent);
    expect(sent).toEqual([
      '(4-0-0+0)R>=7[,1,12] ≪架空の拳銃≫命中判定（射撃・暗器、必殺12）',
      '(4-0-0+0)R>=7[,1,12S] ≪架空の拳銃≫命中判定（射撃・暗器、必殺12）必殺で止める',
      '(4-0-0+0)R>=8[,1,13] ≪架空のバット≫命中判定（格闘）',
      '(4-0-0+0)R>=9[,1,13] ≪架空の猟銃≫命中判定（射撃）',
      '(4-0-0+0)R>=5[,1,13] 命中判定',
    ]);
    const damage = await sendLine(piece, lineStartingWith(piece, 'C(+0)'), system);
    expect(resultNumberOf(damage.roll)).toBe('0');
  });

  it('必殺のある武器は、必殺で振る行と、必殺が出たら止める行がある', async () => {
    const sixes = withFixedDice(await loadGameSystem('Satasupe'), [6]);
    const [critical, stop] = paletteLinesOf(piece).filter((line) => line.includes('≪架空の拳銃≫命中判定'));
    // 目はどれも 6 で、2D6 は 12。攻撃力 4 なら 4 回振り、どの回も必殺 12 に届く。止める行は 1 回目で止まる
    const rolled = (await sendLine(piece, critical, sixes)).roll;
    expect(rolled).toContain('【難易度7、ファンブル率1、必殺12】');
    expect(rolled).toContain('→ 成功度4');
    const stopped = (await sendLine(piece, stop, sixes)).roll;
    expect(stopped).toContain('【難易度7、ファンブル率1、必殺12】');
    expect(stopped).toContain('→ 1[6,6]『必殺！』\n→ 成功度1');
  });

  it('武器の表のセルを書き換えると、攻撃の行の振り方も変わる', async () => {
    findFieldOf(piece, '武器/架空の拳銃/命中')!.value = '9';
    findFieldOf(piece, '武器/架空の拳銃/必殺')!.value = 11;
    findFieldOf(piece, '武器/架空の拳銃/ダメージ')!.value = '+{破壊力}+4';
    const [critical] = paletteLinesOf(piece).filter((line) => line.includes('≪架空の拳銃≫命中判定'));
    expect((await sendLine(piece, critical, system)).sent).toBe(
      '(4-0-0+0)R>=9[,1,11] ≪架空の拳銃≫命中判定（射撃・暗器、必殺12）'
    );
    const damage = await sendLine(piece, lineStartingWith(piece, 'C({武器/架空の拳銃/ダメージ})'), system);
    expect(resultNumberOf(damage.roll)).toBe('6');
  });

  it('ファンブル率を書き換えると、どの判定の行も、そのファンブル値で振る', async () => {
    findFieldOf(piece, 'ファンブル率')!.value = 2;
    const checks = paletteLinesOf(piece).filter((line) => /^\(.*\)R>=/.test(line));
    for (const line of checks) {
      const { roll } = await sendLine(piece, line, system);
      expect(roll, line).toContain('ファンブル率2');
    }
  });

  it('同じ名前の武器も、番号を付けたグループの名前の行で、それぞれの命中で振れる', async () => {
    const other = importSheetPiece(
      satasupeSheet(
        withValueAt('weapons', [
          { name: '試しの銃', aim: '7' },
          { name: '試しの銃', aim: '9' },
        ])
      )
    );
    try {
      const hits = paletteLinesOf(other).filter((line) => line.includes('≪試しの銃'));
      const sent = [];
      for (const line of hits) sent.push((await sendLine(other, line, system)).sent);
      expect(sent).toEqual(['(4-0-0+0)R>=7[,1,13] ≪試しの銃≫命中判定', '(4-0-0+0)R>=9[,1,13] ≪試しの銃(2)≫命中判定']);
    } finally {
      other.destroy();
    }
  });

  it('名称に全角の英数字と改行のある武器も、行の名前で表のセルを読んで振れる', async () => {
    const other = importSheetPiece(
      satasupeSheet(withValueAt('weapons', [{ name: '試しのＸ\n2号', aim: '7', damage: '5' }]))
    );
    try {
      const hit = await sendLine(
        other,
        lineStartingWith(other, '({攻撃力}{重傷}+0)R>={武器/試しのX 2号/命中}'),
        system
      );
      expect(hit.sent).toBe('(4-0-0+0)R>=7[,1,13] ≪試しのX 2号≫命中判定');
      expect(hit.roll).toContain('難易度7');
      const damage = await sendLine(other, lineStartingWith(other, 'C({武器/試しのX 2号/ダメージ})'), system);
      expect(resultNumberOf(damage.roll)).toBe('5');
    } finally {
      other.destroy();
    }
  });

  it('表の行は、どれも本物のサタスペのダイスで振られる', async () => {
    // リソース操作の見出しのお酒の行（`NPCT :精神点+1LZ …`）は、表の行でないので除く
    const tables = paletteLinesOf(piece).filter((line) => /^[A-Za-z]+T [^:]*$/.test(line));
    expect(tables).toHaveLength(26);
    for (const line of tables) {
      const { roll } = await sendLine(piece, line, system);
      expect(roll, line).not.toBe('');
    }
  });
});

describe('リソース操作の見出し（サタスペの仕様書「リソース操作の見出し」）', () => {
  let piece: GameCharacter;
  let system: GameSystemClass;
  beforeEach(async () => {
    piece = importSheetPiece(satasupeSheet());
    system = withFixedDice(await loadGameSystem('Satasupe'), [3]);
  });
  afterEach(() => piece.destroy());

  /** 肉体点・精神点・サイフの今の値 */
  const pointsOf = (target: GameCharacter) => ({
    肉体点: currentOf(target, '肉体点'),
    精神点: currentOf(target, '精神点'),
    サイフ: currentOf(target, 'サイフ'),
  });

  it('肉体点と精神点を減らす行は、- の後に書いた量だけ減らし、0 より下にならない', async () => {
    await sendLine(piece, lineStartingWith(piece, ':肉体点-LZ').replace(':肉体点-', ':肉体点-3'), system);
    await sendLine(piece, lineStartingWith(piece, ':精神点-LZ').replace(':精神点-', ':精神点-20'), system);
    expect(pointsOf(piece)).toEqual({ 肉体点: 7, 精神点: 0, サイフ: 2 });
  });

  it('買い物は、使う前のサイフの値を出して、サイフを 1 使う', async () => {
    const { sent } = await sendLine(piece, lineStartingWith(piece, ':サイフ-1LZ'), system);
    expect(sent).toContain('買い物（値段2以下）');
    expect(pointsOf(piece)).toEqual({ 肉体点: 10, 精神点: 10, サイフ: 1 });
  });

  /** 睡眠の組。期待値は睡眠の後の肉体点・精神点・サイフの今の値で、引数は睡眠の前の肉体点と精神点の今の値 */
  type SleepCase = { expected: ReturnType<typeof pointsOf>; params: [number, number] };

  /**
   * 取り込んだコマの肉体点と精神点の今の値を変えて睡眠の行を送り、肉体点・精神点・サイフの今の値を読む。
   *
   * @param body 睡眠の前の肉体点の今の値
   * @param mental 睡眠の前の精神点の今の値
   * @returns 睡眠の後の肉体点・精神点・サイフの今の値
   * @throws {Error} 肉体点・精神点・サイフのどれかが見つからないか 2 つ以上あるときと、睡眠の行がないか 2 つ以上あるとき
   */
  const pointsAfterSleepAt = async (body: number, mental: number) => {
    setCurrent(piece, '肉体点', body);
    setCurrent(piece, '精神点', mental);
    await sendLine(piece, lineStartingWith(piece, ':精神点+({快適度}-0)LZ'), system);
    return pointsOf(piece);
  };

  it.each<SleepCase>([
    // 重傷でなく、精神点は快適度だけ回復すると最大値を超える
    { expected: { 肉体点: 8, 精神点: 10, サイフ: 2 }, params: [7, 2] },
  ])(
    '肉体点と精神点が $params の睡眠は、精神点を快適度だけ、肉体点を重傷でなければ 1 回復し、最大値を超えずに $expected にする（代表的な値）',
    async ({ expected, params }) => {
      const actual = await pointsAfterSleepAt(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<SleepCase>([
    // 肉体点が重傷になる閾値
    { expected: { 肉体点: 5, 精神点: 10, サイフ: 2 }, params: [5, 2] },
    // 肉体点と精神点がどちらもちょうど最大値まで回復する
    { expected: { 肉体点: 10, 精神点: 10, サイフ: 2 }, params: [9, 0] },
  ])(
    '肉体点と精神点が $params の睡眠は、精神点を快適度だけ、肉体点を重傷でなければ 1 回復し、最大値を超えずに $expected にする（境界値）',
    async ({ expected, params }) => {
      const actual = await pointsAfterSleepAt(...params);
      expect(actual).toEqual(expected);
    }
  );

  it('睡眠の行の -0 を書き換えると、快適度から引いた量だけ精神点を回復する', async () => {
    setCurrent(piece, '精神点', 0);
    const line = lineStartingWith(piece, ':精神点+({快適度}-0)LZ').replace('-0)', '-2)');
    await sendLine(piece, line, system);
    expect(currentOf(piece, '精神点')).toBe(8);
  });

  it('食事、ファンブルからの逆転、お酒は、精神点を動かす', async () => {
    setCurrent(piece, '精神点', 5);
    await sendLine(piece, lineStartingWith(piece, ':精神点+1LZ'), system);
    expect(currentOf(piece, '精神点')).toBe(6);
    await sendLine(piece, lineStartingWith(piece, ':精神点-1D6LZ'), system);
    expect(currentOf(piece, '精神点')).toBe(3);
    const drink = await sendLine(piece, lineStartingWith(piece, 'NPCT :精神点+1LZ'), system);
    expect(drink.roll).not.toBe('');
    expect(currentOf(piece, '精神点')).toBe(4);
  });

  it('精神点が最大値なら、回復しても最大値を超えない', async () => {
    await sendLine(piece, lineStartingWith(piece, ':精神点+1LZ'), system);
    expect(currentOf(piece, '精神点')).toBe(10);
  });
});
