// 保管所のアリアンロッド2E の取り込みの動きのテスト。
// 保管所のアリアンロッド2E の取り込みの組のシートの見分けと、形式の見分けの入口から組み立てまで通したコマと、
// そのパレットの行を、アックスの本物の処理（参照）で確かめる。
// 同じキャラクターを書いたゆとシートのシートと、同じ欄とパレットになることも確かめる。
import { TestBed } from '@angular/core/testing';
import { GameCharacter } from '@axe/domain/character/game-character';
import { parseImportedCharacterJson } from '@axe/domain/character/import/character-import-format';
import { CharasheetRecord } from '@axe/domain/character/import/charasheet-record';
import { ImportedCharacter } from '@axe/domain/character/import/imported-character';
import { CHARASHEET_AR2E_IMPORT } from '@axe/domain/character/import/system-profiles/charasheet-ar2e/charasheet-ar2e-profile';
import { evaluateCharacterReferences } from '@axe/domain/chat/chat-palette';
import { DataElementFieldType } from '@axe/domain/data/data-element';
import {
  baseCharasheet,
  charasheetWith,
  CONNECTION_TABLE_COLUMNS,
  withSkillTable,
} from '@axe/testing/charasheet-ar2e/charasheet-ar2e-fixtures';
import {
  elementOf,
  findFieldOf,
  importSheetPiece,
  paletteLinesOf,
  referenceNamesOf,
  withImportedPiece,
} from '@axe/testing/sheet-import/imported-piece';
import { SheetChange, withoutKeys, withTable, withValues } from '@axe/testing/sheet-import/sheet-changes';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';
import { baseSheet } from '@axe/testing/ytsheet-ar2e/ytsheet-ar2e-fixtures';

/** シートの番号 1234567 の、キャラクター保管所の表示画面のアドレス */
const VIEW_URL = 'https://charasheet.vampire-blood.net/1234567';

/** 命中の合計のあるシートの、右手と左手と合計の命中判定の行 */
const ALL_ACCURACY_LINES = [
  '{命中ダイス}D6+{右手命中}>? 命中判定≪試しの剣≫(右手)',
  '{命中ダイス}D6+{左手命中}>? 命中判定≪試しの短剣≫(左手)',
  '{命中ダイス}D6+{命中}>? 命中判定≪試しの剣≫≪試しの短剣≫',
];

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
});

/**
 * 中間の形の欄から、値を除いた並び（見出しと項目の名前、種類、設定、リソースか）を取り出す。
 *
 * @param imported 取り込みの中間の形
 * @returns 欄の並び
 */
function layoutOf(imported: ImportedCharacter) {
  return imported.sections.map((section) => ({
    label: section.label,
    groups: section.groups.map((group) => ({
      label: group.label,
      settings: group.settings,
      fields: group.fields.map((field) => ({
        label: field.label,
        kind: field.kind,
        settings: field.settings,
        resource: field.extendedType?.kind === 'resource',
      })),
    })),
  }));
}

/**
 * 架空のシートを変えて取り込んだコマの、参照で探した項目の値を文字にして読み、コマを片付ける。
 *
 * @param changes 架空のシートを変える道具（かける順）
 * @param reference 項目を探す参照（見出しをたどる参照）
 * @returns 項目の値の文字
 * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったときと、項目が見つからないか 2 つ以上あるとき
 */
const fieldValueOf = (changes: SheetChange[], reference: string): string =>
  withImportedPiece(charasheetWith(...changes), (piece) => String(elementOf(piece, reference).value));

describe('取り込むシート（アリアンロッド2E の仕様書「取り込むシート」）', () => {
  /** 見分けるシートの組。期待値は、見分けるかと、取り込んだ中間の形の取り込み元の形式とダイスボットの組 */
  type RecognizedCase = { name: string; expected: [boolean, [string, string]]; params: [unknown] };

  /** 見分けないデータの組。期待値は、見分けるか */
  type UnrecognizedCase = { name: string; expected: boolean; params: [unknown] };

  /** ほかのシステムのシートの組。期待値は、取り込んだ中間の形の取り込み元の形式と、判定の見出しがあるかの組 */
  type OtherSystemCase = { expected: [string, boolean]; params: [string] };

  /**
   * データを保管所のアリアンロッド2E のシートと見分けるかと、取り込みの入口で読んだ中間の形の取り込み元の形式とダイスボットを読む。
   *
   * @param data 貼られたデータ
   * @returns 見分けるかと、取り込み元の形式とダイスボットの組の組。中間の形がなければ形式とダイスボットは undefined
   */
  const recognitionAndImportOf = (data: unknown) => {
    const imported = parseImportedCharacterJson(data);
    return [CHARASHEET_AR2E_IMPORT.recognizes(new CharasheetRecord(data)), [imported?.sourceFormat, imported?.dicebot]];
  };

  /**
   * データを保管所のアリアンロッド2E のシートと見分けるかを読む。
   *
   * @param data 貼られたデータ
   * @returns 見分けるか
   */
  const recognitionOf = (data: unknown) => CHARASHEET_AR2E_IMPORT.recognizes(new CharasheetRecord(data));

  /**
   * システムの印を置き換えた土台のシートを、取り込みの入口で読み、取り込み元の形式と、パレットに判定の見出しがあるかを読む。
   *
   * @param game システムの印
   * @returns 取り込み元の形式と、判定の見出しがあるかの組
   */
  const otherSystemImportOf = (game: string) => {
    const imported = parseImportedCharacterJson(charasheetWith(withValues({ game })));
    return [imported?.sourceFormat, imported?.commands.includes('//--- 判定')];
  };

  it.each<RecognizedCase>([
    { name: '土台のシート', expected: [true, ['charasheet', 'Arianrhod']], params: [baseCharasheet()] },
  ])(
    '$name の、保管所のアリアンロッド2E のシートとの見分けと、取り込んだ中間の形の形式とダイスボットは $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = recognitionAndImportOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<RecognizedCase>([
    {
      name: 'キャラクター名の項目のないシート',
      expected: [true, ['charasheet', 'Arianrhod']],
      params: [charasheetWith(withoutKeys('pc_name'))],
    },
  ])(
    '$name の、保管所のアリアンロッド2E のシートとの見分けと、取り込んだ中間の形の形式とダイスボットは $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = recognitionAndImportOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<UnrecognizedCase>([
    // 「システムの印が ara2」を破る（ほかのシステムの印）
    { name: 'システムの印が dx3 のシート', expected: false, params: [charasheetWith(withValues({ game: 'dx3' }))] },
    { name: 'システムの印が coc のシート', expected: false, params: [charasheetWith(withValues({ game: 'coc' }))] },
    // 「システムの印が ara2」を破る（神我狩の印）
    { name: 'システムの印が kmgkr のシート', expected: false, params: [charasheetWith(withValues({ game: 'kmgkr' }))] },
    // 「システムの印が書かれたまま ara2」を破る（ほかの書き方のシステムの名前）
    {
      name: 'システムの印が arianrhod のシート',
      expected: false,
      params: [charasheetWith(withValues({ game: 'arianrhod' }))],
    },
    // 「システムの印が書かれたまま ara2」を破る（大文字）
    { name: 'システムの印が ARA2 のシート', expected: false, params: [charasheetWith(withValues({ game: 'ARA2' }))] },
    // 「システムの印が書かれたまま ara2」を破る（前後に空白）
    {
      name: 'システムの印が「 ara2 」のシート',
      expected: false,
      params: [charasheetWith(withValues({ game: ' ara2 ' }))],
    },
    // 「システムの印が書かれたまま ara2」を破る（全角）
    {
      name: 'システムの印が「ａｒａ２」のシート',
      expected: false,
      params: [charasheetWith(withValues({ game: 'ａｒａ２' }))],
    },
    // 「システムの印は文字」を破る（配列）
    { name: 'システムの印が配列のシート', expected: false, params: [charasheetWith(withValues({ game: ['ara2'] }))] },
    // 「システムの印が ara2」を破る（空の文字）
    { name: 'システムの印が空の文字のシート', expected: false, params: [charasheetWith(withValues({ game: '' }))] },
    // 「システムの印がある」を破る（ゆとシートのデータ）
    { name: 'ゆとシートのアリアンロッド2E の土台のシート', expected: false, params: [baseSheet()] },
  ])(
    '$name は定義の外で、保管所のアリアンロッド2E のシートとの見分けは $expected（エラーケース）',
    ({ expected, params }) => {
      const actual = recognitionOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<OtherSystemCase>([
    // 「どれかの取り込みが見分けるデータ」を破る、キャラクター保管所のほかのシステムのシート
    { expected: ['charasheet', false], params: ['dx3'] },
    { expected: ['charasheet', false], params: ['coc'] },
    { expected: ['charasheet', false], params: ['arianrhod'] },
    { expected: ['charasheet', false], params: [''] },
  ])(
    'システムの印が $params のシートはフォーク元の読み取りに回り、取り込み元の形式と、判定の見出しがあるかは $expected（エラーケース）',
    ({ expected, params }) => {
      const actual = otherSystemImportOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it('同じキャラクターを書いたゆとシートのシートと、同じパレットと、同じ並びの欄になる', () => {
    const fromCharasheet = parseImportedCharacterJson(baseCharasheet())!;
    const fromYtsheet = parseImportedCharacterJson(baseSheet())!;
    expect(fromCharasheet.commands).toBe(fromYtsheet.commands);
    expect(layoutOf(fromCharasheet)).toEqual(layoutOf(fromYtsheet));
  });
});

describe('基本の項目（アリアンロッド2E の仕様書「基本の項目」）', () => {
  it('ダイスボットはアリアンロッド', () => {
    withImportedPiece(baseCharasheet(), (piece) => {
      expect(piece.chatPalette?.dicebot).toBe('Arianrhod');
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
    withImportedPiece(charasheetWith(withValues({ pc_name: name })), (piece) => piece.name);

  it.each<NameCase>([{ expected: '架空の冒険者', params: ['架空の冒険者'] }])(
    'キャラクター名が $params のシートのコマの名前は $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = pieceNameOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<NameCase>([
    { name: '題名があり、キャラクター名が空の文字のシート', expected: 'インポートキャラクター', params: [''] },
  ])('$name のコマの名前は、題名にせずに $expected（境界値）', ({ expected, params }) => {
    const actual = pieceNameOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<NameCase>([{ expected: '試しのＰＣ', params: ['試しのＰＣ'] }])(
    'キャラクター名が $params のシートのコマの名前は、シートの値を半角にせずに $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = pieceNameOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it('シートのデータに色の項目があっても、コマの発言の色は黒', () => {
    withImportedPiece(charasheetWith(withValues({ color: '#336699' })), (piece) => {
      expect(piece.chatColorCode[0]).toBe('#000000');
    });
  });

  /** 参照元の組。期待値はプロフィールのグループ「基本」の最後の項目の名前と種別と値で、引数はシートの番号 */
  type ReferenceCase = { name: string; expected: [string, string, string]; params: [unknown] };

  /**
   * シートの番号を置き換えた土台のシートを取り込んだコマの、プロフィールのグループ「基本」の最後の項目を読み、コマを片付ける。
   *
   * @param dataId シートの番号（`data_id`）の値
   * @returns 最後の項目の名前と種別と値の組
   * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったときと、プロフィールのグループ「基本」がないとき
   */
  const lastProfileFieldOf = (dataId: unknown) => {
    const piece = importSheetPiece(charasheetWith(withValues({ data_id: dataId })));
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
      name: 'シートの番号が 1234567 のシート',
      expected: ['参照元', DataElementFieldType.LONG_TEXT, VIEW_URL],
      params: [1234567],
    },
  ])(
    '$name の、プロフィールのグループ「基本」の最後の項目の名前と種別と値は、表示画面のアドレスの $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = lastProfileFieldOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<ReferenceCase>([
    { name: 'シートの番号が空の文字のシート', expected: ['参照元', DataElementFieldType.LONG_TEXT, ''], params: [''] },
  ])(
    '$name の、プロフィールのグループ「基本」の最後の項目の名前と種別と値は $expected（境界値）',
    ({ expected, params }) => {
      const actual = lastProfileFieldOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('取り込む値（共通の仕様書「シートの取り込みの仕様書」）', () => {
  /** 項目の値の組。期待値は項目の値で、引数は架空のシートを変える道具と、項目を探す参照 */
  type FieldValueCase = { name: string; expected: string; params: [SheetChange[], string] };

  it.each<FieldValueCase>([
    {
      name: 'コネクションの関係が「ＰＣ１の友」のシートの、コネクションの関係',
      expected: 'PC1の友',
      params: [[withTable(CONNECTION_TABLE_COLUMNS, [['試しの友', 'ＰＣ１の友']])], 'コネクション/試しの友/関係'],
    },
    {
      name: 'トラップ探知のダイス数が「３」のシートの、トラップ探知ダイス',
      expected: '3',
      params: [[withValues({ dice_wanatanti: '３' })], '判定/特殊な判定/トラップ探知ダイス'],
    },
  ])('$name の値は、全角の英数字を半角にした「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = fieldValueOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<FieldValueCase>([
    {
      name: '移動力が「05」のシートの、移動力',
      expected: '05',
      params: [[withValues({ BSUM7: '05' })], 'リソース/基本/移動力'],
    },
    {
      name: '回避が「+3」のシートの、回避',
      expected: '+3',
      params: [[withValues({ BSUM3: '+3' })], '戦闘/基本/回避'],
    },
  ])('$name の値は、数に直さずに書かれたままの「$expected」（間違えやすいケース）', ({ expected, params }) => {
    const actual = fieldValueOf(...params);
    expect(actual).toBe(expected);
  });
});

describe('スキルのセクション（アリアンロッド2E の仕様書「スキルのセクション」）', () => {
  it('スキルの説明のコストは、0 か空なら「―」', () => {
    withImportedPiece(charasheetWith(), (piece) => {
      expect(elementOf(piece, 'スキル/DRの直後/テストガード').value).toContain('[コスト:―]');
      expect(elementOf(piece, 'スキル/パッシブ/トレーニング:筋力').value).toContain('[コスト:―]');
    });
  });

  /**
   * コストを置き換えたスキルだけをスキルの表に持つシートを取り込んだコマの、スキルの説明のコストの部分を読み、コマを片付ける。
   *
   * @param cost スキルのコストの値
   * @returns スキルの説明の `[コスト:…]` の「…」。説明にコストの部分がなければ undefined
   * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったときと、スキルの項目が見つからないとき
   */
  const costTextOf = (cost: string) =>
    withImportedPiece(
      charasheetWith(withSkillTable('skill', { name: '試しの守り', timing: 'DRの直後', cost })),
      (piece) => /\[コスト:([^\]]*)\]/.exec(String(elementOf(piece, 'スキル/DRの直後/試しの守り').value))?.[1]
    );

  it.each<{ expected: string; params: [string] }>([{ expected: '―', params: ['０'] }])(
    'コストが全角の $params のスキルの説明のコストは、半角にした「0」と同じく $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = costTextOf(...params);
      expect(actual).toBe(expected);
    }
  );
});

describe('合計の仕方（アリアンロッド2E の仕様書「合計の仕方」）', () => {
  /** 命中判定の行の組。期待値は命中判定の行で、引数は架空のシートを変える道具 */
  type AccuracyLinesCase = { name: string; expected: string[]; params: SheetChange[] };

  /**
   * 架空のシートを変えて取り込んだコマの、パレットの命中判定の行を読み、コマを片付ける。
   *
   * @param changes 架空のシートを変える道具（かける順）
   * @returns 命中判定の行（パレットの順）
   * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったとき
   */
  const accuracyLinesOf = (...changes: SheetChange[]) =>
    withImportedPiece(charasheetWith(...changes), (piece) =>
      paletteLinesOf(piece).filter((line) => line.includes(' 命中判定'))
    );

  it.each<AccuracyLinesCase>([
    {
      name: '命中の合計が「7」で、攻撃力の合計が「12」のシート',
      expected: ALL_ACCURACY_LINES,
      params: [withValues({ BSUM1T: '7', BSUM2T: '12' })],
    },
  ])('$name は全部表示で、右手と左手と合計の命中判定の行を作る（代表的な値）', ({ expected, params }) => {
    const actual = accuracyLinesOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<AccuracyLinesCase>([
    {
      name: '命中の合計が全角の「１２」のシート',
      expected: ALL_ACCURACY_LINES,
      params: [withValues({ BSUM1T: '１２' })],
    },
  ])(
    '$name は、半角にした命中の合計で見て全部表示で、右手と左手と合計の命中判定の行を作る（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = accuracyLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('キャラクター保管所の「CL」を含む装備の値（アリアンロッド2E の仕様書「キャラクター保管所の「CL」を含む装備の値」）', () => {
  /** 右手攻撃力の組。期待値は右手攻撃力の値で、引数は架空のシートを変える道具 */
  type RightAttackCase = { name: string; expected: string; params: SheetChange[] };

  /**
   * 架空のシートを変えて取り込んだコマの、右手攻撃力の値を読み、コマを片付ける。
   *
   * @param changes 架空のシートを変える道具（かける順）
   * @returns 右手攻撃力の値の文字
   * @throws {Error} 形式の見分けで、取り込めるデータと見分けられなかったときと、右手攻撃力が見つからないとき
   */
  const rightAttackOf = (...changes: SheetChange[]) => fieldValueOf(changes, '戦闘/基本/右手攻撃力');

  it.each<RightAttackCase>([
    {
      name: '右手攻撃力の合計が「20」で、右手の欄が「CL+8」で、他の欄が「CL+20」のシート',
      expected: '20+{CL}+8+{CL}+20',
      params: [withValues({ BSUM2R: '20', BIR2: 'CL+8', BOT2: 'CL+20' })],
    },
  ])('$name の右手攻撃力は $expected（代表的な値）', ({ expected, params }) => {
    const actual = rightAttackOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<RightAttackCase>([
    {
      name: '右手攻撃力の合計が「9」で、頭の欄が全角の「ＣＬ」のシート',
      expected: '9+{CL}',
      params: [withValues({ BIH2: 'ＣＬ' })],
    },
  ])('$name の右手攻撃力は、半角にした欄をつないだ $expected（間違えやすいケース）', ({ expected, params }) => {
    const actual = rightAttackOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<RightAttackCase>([
    // 「半角にした値に CL を含む」を破る（小文字の l）
    {
      name: '右手攻撃力の合計が「9」で、右手の欄が「Cl+8」のシート',
      expected: '9',
      params: [withValues({ BIR2: 'Cl+8' })],
    },
  ])('$name の右手攻撃力は、欄をつながずに $expected（エラーケース）', ({ expected, params }) => {
    const actual = rightAttackOf(...params);
    expect(actual).toBe(expected);
  });
});

describe('チャットパレット（アリアンロッド2E の仕様書「チャットパレット」）', () => {
  /**
   * パレットのすべての送れる行で、どの参照も、コマの中の値のある項目にちょうど 1 つ当たり、
   * 参照を埋めた後に参照が残らないことを確かめる。
   *
   * @param piece コマ
   * @throws {Error} 項目に当たらない参照か、値のない項目への参照か、埋めた後に残る参照があるとき（テストの失敗）
   * @throws {TypeError} コマにチャットパレットがないとき
   */
  function expectEveryReferenceFilled(piece: GameCharacter): void {
    for (const line of paletteLinesOf(piece)) {
      for (const name of referenceNamesOf(line)) {
        const field = findFieldOf(piece, name);
        expect(field, name).not.toBeNull();
        expect(field!.value, name).not.toBe('');
      }
      expect(referenceNamesOf(evaluateCharacterReferences(line, piece).text), line).toEqual([]);
    }
  }

  it.each<[string, SheetChange[]]>([
    ['命中の合計がなく、合計しない', []],
    ['命中の合計があり、全部表示', [withValues({ IL_type: '片手剣', BSUM1T: '7', BSUM2T: '12' })]],
    [
      '魔術・呪歌・錬金術の判定を使わない（判定の値が初期値になる）',
      [withoutKeys('THG6', 'THG7', 'THG8', 'dice_majutu', 'dice_juka', 'dice_renkin')],
    ],
    ['装備の表の頭の攻撃力の欄が CL', [withValues({ BIH2: 'CL' })]],
  ])('%s: パレットの全部の参照が、値のある項目に当たる', (_, changes) => {
    withImportedPiece(charasheetWith(...changes), expectEveryReferenceFilled);
  });
});
