// キャラクター保管所の神我狩の取り込みの動きのテスト。
// 取り込みから組み立てまで通したコマと、そのパレットの行を、アックスの本物の処理（参照、計算の欄、リソース操作、ダイス）で確かめる。
import { TestBed } from '@angular/core/testing';
import { GameCharacter } from '@axe/domain/character/game-character';
import { parseImportedCharacterJson } from '@axe/domain/character/import/character-import-format';
import { buildCharasheetDedicatedCharacter } from '@axe/domain/character/import/system-profiles/charasheet-dedicated-profiles';
import { DataElement, DataElementAttribute, DataElementFieldType } from '@axe/domain/data/data-element';
import { evaluateCalcElement } from '@axe/domain/data/data-element-calc-env';
import { drawsAsTable } from '@axe/domain/data/table-layout';
import {
  ARMS_TABLE_COLUMNS,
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
import { withTable, withValues } from '@axe/testing/sheet-import/sheet-changes';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';
import GameSystemClass from 'bcdice/lib/game_system';

// パレットの行を送る下準備（`sendLine`）は、送る処理を、アプリの部品の組から取り出して使う
beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
});

/** 専用の取り込みのパレットにだけある見出しの行 */
const OWN_PALETTE_HEADING = '//--- 受動判定（目標値）';

describe('神我狩の取り込みの対象（仕様書「神我狩の取り込みの対象」「神我狩のコマのダイスボット」）', () => {
  it('キャラクター保管所の神我狩のシートを見分け、専用の取り込みで、ダイスボットが神我狩のコマにする', () => {
    expect(buildCharasheetDedicatedCharacter(kamigakariCharasheet())?.dicebot).toBe('Kamigakari');
    const imported = parseImportedCharacterJson(kamigakariCharasheet());
    expect(imported?.dicebot).toBe('Kamigakari');
    expect(imported?.name).toBe('試しの神狩り');
    expect(imported?.sourceFormat).toBe('charasheet');
    // フォーク元の汎用の取り込みもダイスボットを神我狩にするので、専用の取り込みを通ったかはパレットで見る
    expect(imported?.commands.split('\n')).toContain(OWN_PALETTE_HEADING);
  });

  it.each([['ara2'], ['dx3'], ['coc'], ['']])('システムの印が %j のシートは、神我狩と見分けない', (game) => {
    const sheet = kamigakariCharasheet(withValues({ game }));
    expect(buildCharasheetDedicatedCharacter(sheet)?.dicebot).not.toBe('Kamigakari');
    expect(parseImportedCharacterJson(sheet)?.dicebot).not.toBe('Kamigakari');
  });
});

describe('神我狩のシートの値の扱い（仕様書「神我狩のシートの値の扱い」）', () => {
  it.each([
    ['表の列の長さがそろわない', withValues({ arms_hit: ['1'], skill_memo: [] })],
    ['表の列が配列でない', withValues({ arms_name: '刀', skill_name: null, item_name: 3 })],
    [
      '名前が変な値',
      withTable(ARMS_TABLE_COLUMNS, [
        ['toString', '1', '0', '1', '', '', '', '10', '7', ''],
        ['{刀}', '1', '0', '1', '', '', '', '9', '6', ''],
        ['刀/改\\二', '1', '0', '1', '', '', '', '8', '5', ''],
        ['　', '1', '0', '1', '', '', '', '8', '5', ''],
      ]),
    ],
    ['項目の値が null や数', withValues({ data_title: null, NP9: 30, money: null, shuzoku_type_id: 1, Level: null })],
  ])('%s シートも、取り込みが止まらず、神我狩のコマになる', (_, change) => {
    const imported = parseImportedCharacterJson(kamigakariCharasheet(change));
    expect(imported?.dicebot).toBe('Kamigakari');
    withImportedPiece(kamigakariCharasheet(change), (piece) => {
      expect(paletteLinesOf(piece).length).toBeGreaterThan(0);
    });
  });
});

describe('キャラクター保管所の神我狩の値の読み方（仕様書「キャラクター保管所の神我狩の値の読み方」）', () => {
  it('コマの色はない', () => {
    expect(parseImportedCharacterJson(kamigakariCharasheet(withValues({ color: '#ff0000' })))?.color).toBeFalsy();
  });
});

describe('取り込んだコマの名前（仕様書「取り込んだコマの名前と色」）', () => {
  it.each([
    ['前後の空白（全角の空白も）は、除く', ' 試しの神狩り　', '試しの神狩り'],
    ['空白だけなら、アックスの名前の代わりにする', '　', 'インポートキャラクター'],
  ])('%s', (_, pcName, expected) => {
    withImportedPiece(kamigakariCharasheet(withValues({ pc_name: pcName })), (piece) => {
      expect(piece.name).toBe(expected);
    });
  });
});

describe('神我狩のコマに載せる文字（仕様書「神我狩のコマに載せる文字」）', () => {
  /** 《》、参照の印、操作の印、改行を含む文 */
  const WRITTEN = '《ファイアボルト》で{体力}点 :生命力-1 &恐怖 t:霊紋-1\r\n2 行目';

  it('欄の文字は、《》、{ }、操作の印、改行を直さず、書かれたまま載せる', () => {
    const sheet = kamigakariCharasheet(
      withTable(SKILL_TABLE_COLUMNS, [['試しの一撃', '攻撃', '', '', '', '', WRITTEN, '']]),
      withValues({ pc_making_memo: WRITTEN })
    );
    withImportedPiece(sheet, (piece) => {
      expect(String(elementOf(piece, '特性とタレント/試しの一撃/効果').value)).toBe(WRITTEN);
      expect(String(findFieldOf(piece, 'その他メモ')!.value)).toBe(WRITTEN);
    });
  });

  it('パレットの行では、武器とタレントの名前を ≪≫ で囲む。≪≫ の中は表の行の名前のまま', () => {
    const sheet = kamigakariCharasheet(
      withTable(ARMS_TABLE_COLUMNS, [['《刀》/改', '1', '0', '1', '', '', '', '10', '7', '']]),
      withTable(SKILL_TABLE_COLUMNS, [['《技》', '攻撃', '', '', '', '', '', '']])
    );
    withImportedPiece(sheet, (piece) => {
      const lines = paletteLinesOf(piece);
      expect(lines).toContain('2D6+{武器/《刀》\\/改/命中値}>=? 命中判定≪《刀》/改≫');
      expect(lines.some((line) => line.startsWith('≪《技》≫'))).toBe(true);
    });
  });
});

describe('神我狩のコマの欄の設定（仕様書「神我狩の欄の項目の設定」「欄の設定の書き方」）', () => {
  let piece: GameCharacter;
  beforeEach(() => (piece = importSheetPiece(kamigakariCharasheet())));
  afterEach(() => piece.destroy());

  it.each([
    ['生命力', 30, '30', { 'min-base': '0', 'cs-change-effect': 'true' }],
    ['霊紋', 22, '22', { 'min-base': '0', 'cs-change-effect': 'true' }],
    ['感情', 3, '7', { 'min-base': '0' }],
  ])('%s は、今 %i・最大 %s のリソースの欄で、設定 %j を付ける', (name, current, max, attributes) => {
    const field = elementOf(piece, `リソース/基本/${name}`);
    expect(field.isNumberResource).toBe(true);
    expect(field.currentValue).toBe(String(current));
    expect(String(field.value)).toBe(max);
    for (const [attribute, value] of Object.entries(attributes)) expect(field.getAttribute(attribute)).toBe(value);
  });

  it.each([
    ['移動力', { unit: 'マス', min: '0' }],
    ['全力移動', { unit: 'マス', min: '0' }],
    ['レベル', { min: '1' }],
    ['所持金', { unit: 'G', min: '' }],
  ])('%s の数値の欄に、設定 %j を付ける', (name, attributes) => {
    const field = findFieldOf(piece, name)!;
    for (const [attribute, value] of Object.entries(attributes)) expect(field.getAttribute(attribute)).toBe(value);
  });

  it('主能力値は、能力基本値の最大を出す計算の欄で、能力基本値を書き換えると変わる', () => {
    const field = findFieldOf(piece, '主能力値')!;
    expect(field.getAttribute(DataElementAttribute.FIELD_TYPE)).toBe(DataElementFieldType.CALC);
    expect(evaluateCalcElement(field)).toBe('9');
    findFieldOf(piece, '幸運基本値')!.value = 12;
    expect(evaluateCalcElement(field)).toBe('12');
  });

  it('リソースの欄の中の見出し「基本」はポップアップ表示にし、武器・特性とタレント・コネクションだけが表として描かれる', () => {
    expect(elementOf(piece, 'リソース/基本').getAttribute(DataElementAttribute.POPUP)).toBe('true');
    for (const section of ['武器', '特性とタレント', 'コネクション']) {
      expect(drawsAsTable(elementOf(piece, section)), section).toBe(true);
    }
    expect(drawsAsTable(elementOf(piece, '所持品'))).toBe(false);
  });
});

describe('神我狩の所持品の欄の動き（仕様書「神我狩の所持品の欄」「神我狩のシートのデータから作る見出しの名前」）', () => {
  /** 全角の英字を含む同じ名前の所持品を、2 つ持つシート */
  const sheet = () =>
    kamigakariCharasheet(
      withTable(ITEM_TABLE_COLUMNS, [
        ['ＨＰ薬', '2', ''],
        ['ＨＰ薬', '2', ''],
      ])
    );

  it('所持品の中の見出しの名前は、全角の英字を半角にし、同じ名前の後ろに番号を付ける', () => {
    withImportedPiece(sheet(), (piece) => {
      expect(elementOf(piece, '所持品').children.map((child) => (child as DataElement).name)).toEqual([
        'HP薬',
        'HP薬(2)',
      ]);
    });
  });

  it.each([
    [':所持品/HP薬/個数-1LZ', '所持品/HP薬/個数', 1],
    [':HP薬(2)/個数+3', '所持品/HP薬(2)/個数', 5],
    [':ＨＰ薬/個数-1', '所持品/HP薬/個数', 1],
    [':HP薬/個数-5', '所持品/HP薬/個数', 0],
  ])('チャットに %s と送ると、%s が %i になる（個数は 0 より下にならない）', async (line, path, expected) => {
    await withImportedPiece(sheet(), async (piece) => {
      await sendLine(piece, line, await loadGameSystem('Kamigakari'));
      expect(Number(elementOf(piece, path).value)).toBe(expected);
    });
  });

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

describe('神我狩のパレットの参照（仕様書「神我狩のコマのチャットパレット」「神我狩のシートのデータから作る見出しの名前」）', () => {
  let piece: GameCharacter;
  beforeEach(() => (piece = importSheetPiece(kamigakariCharasheet())));
  afterEach(() => piece.destroy());

  it('すべての参照が、値のある項目に、ちょうど 1 つ当たる', () => {
    const names = [...new Set(paletteLinesOf(piece).flatMap(referenceNamesOf))];
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      const field = findFieldOf(piece, name);
      expect(field, name).not.toBeNull();
      const value = field!.isNumberResource ? field!.currentValue : field!.value;
      expect(String(value), name).not.toBe('');
    }
  });

  it('タレントの説明の行は、表のセルを読み、押して送ると、段ごとに改行した文になる', async () => {
    const system = await loadGameSystem('Kamigakari');
    const { sent } = await sendLine(piece, lineStartingWith(piece, '≪試しの守り≫'), system);
    expect(sent).toBe(
      '≪試しの守り≫[取得元:サブ]\n[タイミング:常時][距離:使用者][対象:使用者]\n[コスト:なし]\n[効果]:[装甲]に+1する。'
    );
  });
});

describe('神我狩の同じ名前の特性とタレントの行（仕様書「神我狩のシートのデータから作る見出しの名前」）', () => {
  /** 名前が同じで、タイミングと効果の違う特性とタレントを、2 つ持つシート */
  const sheet = () =>
    kamigakariCharasheet(
      withTable(SKILL_TABLE_COLUMNS, [
        ['試しの技', '攻撃', '', '', '', '', '一つ目の効果。', ''],
        ['試しの技', '常時', '', '', '', '', '二つ目の効果。', ''],
      ])
    );

  it('名前を変えずに並べ、どちらの説明の行も、送ると表のセルを読む参照が空になる', async () => {
    const system = await loadGameSystem('Kamigakari');
    await withImportedPiece(sheet(), async (piece) => {
      expect(elementOf(piece, '特性とタレント').children.map((child) => (child as DataElement).name)).toEqual([
        '試しの技',
        '試しの技',
      ]);
      const lines = paletteLinesOf(piece).filter((line) => line.startsWith('≪試しの技≫'));
      expect(lines).toHaveLength(2);
      for (const line of lines) {
        expect((await sendLine(piece, line, system)).sent).toBe('≪試しの技≫\n[タイミング:]\n[効果]:');
      }
    });
  });
});

describe('神我狩のパレットの行の動き（仕様書「神我狩の判定の見出しのかたまり」「神我狩の受動判定の見出しのかたまり」「神我狩のリソース操作の見出しのかたまり」「神我狩の能動判定の見出しのかたまり」「神我狩のダメージの行の雛形」）', () => {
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
    // 判定 5、判定（目標値）5、受動判定 3、受動判定（目標値）3、能動判定 5（【命中】【発動】、武器 2、両手攻撃）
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
    await sendLine(piece, lineStartingWith(piece, ':霊紋-D6LZ'), system());
    expect(currentOf(piece, '霊紋')).toBe(19);
    setCurrent(piece, '生命力', 0);
    await sendLine(piece, lineStartingWith(piece, ':霊紋-2D6LZ:生命力='), system());
    expect(currentOf(piece, '霊紋')).toBe(12);
    expect(currentOf(piece, '生命力')).toBe(9);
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

  it('武器の行は、武器の表のセルを読むので、セルを書き換えると振り方も変わる', async () => {
    elementOf(piece, '武器/試しの刀/命中値').value = '12';
    const { sent } = await sendLine(piece, lineStartingWith(piece, '2D6+{武器/試しの刀/命中値}'), system());
    expect(sent).toBe('2D6+12>=? 命中判定≪試しの刀≫');
  });
});
