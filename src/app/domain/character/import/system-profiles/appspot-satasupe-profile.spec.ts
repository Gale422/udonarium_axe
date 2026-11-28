// 倉庫のサタスペの取り込みの動きのテスト。
// 取り込みから組み立てまで通したコマと、そのパレットの行を、アックスの本物の処理（参照、計算の欄、リソース操作、ダイス）で確かめる。
import { TestBed } from '@angular/core/testing';
import { GameCharacter } from '@axe/domain/character/game-character';
import { parseImportedCharacterJson } from '@axe/domain/character/import/character-import-format';
import {
  buildAppspotSatasupeCharacter,
  isAppspotSatasupeCharacter,
} from '@axe/domain/character/import/system-profiles/appspot-satasupe-profile';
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
} from '@axe/testing/sheet-import/imported-piece';
import { withoutValueAt, withValueAt } from '@axe/testing/sheet-import/sheet-changes';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';
import GameSystemClass from 'bcdice/lib/game_system';

// パレットの行を送る下準備（`sendLine`）は、送る処理を、アプリの部品の組から取り出して使う
beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
});

describe('サタスペの取り込みの対象（仕様書「サタスペの取り込みの対象」「サタスペのコマのダイスボット」）', () => {
  it('倉庫のサタスペのシートを見分け、専用の取り込みで、ダイスボットがサタスペのコマにする', () => {
    expect(isAppspotSatasupeCharacter(satasupeSheet())).toBe(true);
    const imported = parseImportedCharacterJson(satasupeSheet());
    expect(imported?.dicebot).toBe('Satasupe');
    expect(imported?.name).toBe('架空の運び屋');
    expect(imported?.sourceFormat).toBe('appspot');
  });

  it('アドレスのシステム名がほかのシステムでも、データの中身で見分ける', () => {
    expect(parseImportedCharacterJson(satasupeSheet(), 'dx3')?.dicebot).toBe('Satasupe');
  });

  it.each([['base.gift'], ['cond.wallet']])(
    '%s がないデータは、サタスペと見分けず、フォーク元の倉庫の読み取りに回す',
    (path) => {
      const sheet = satasupeSheet(withoutValueAt(path));
      expect(isAppspotSatasupeCharacter(sheet)).toBe(false);
      expect(buildAppspotSatasupeCharacter(sheet)).toBeNull();
      expect(parseImportedCharacterJson(sheet)?.dicebot).not.toBe('Satasupe');
    }
  );

  it.each([
    ['オブジェクトでない天分値', withValueAt('base.gift', '4')],
    ['配列のサイフ', withValueAt('cond.wallet', ['0'])],
  ])('%s のデータは、サタスペと見分けない', (_case, change) => {
    expect(isAppspotSatasupeCharacter(satasupeSheet(change))).toBe(false);
  });

  it.each([
    ['倉庫のほかのシステム', { base: { name: '架空の人' }, baseAbility: { a: { total: '3' } } }],
    ['ゆとシート', { sheetURL: 'https://example.invalid/ytsheet/ar2e/?id=a', characterName: '架空' }],
    ['キャラクター保管所', { game: 'ara2', data_id: 1 }],
    ['配列', [{ base: { gift: {} }, cond: { wallet: {} } }]],
    ['null', null],
    ['文字', 'satasupe'],
  ])('%s のデータは見分けない', (_case, data) => {
    expect(isAppspotSatasupeCharacter(data)).toBe(false);
  });
});

describe('倉庫のサタスペの値の読み方（仕様書「倉庫のサタスペの値の読み方」）', () => {
  it('コマの色はない', () => {
    expect(parseImportedCharacterJson(satasupeSheet(withValueAt('color', '#ff0000')))?.color).toBeFalsy();
  });
});

describe('サタスペのシートの値の扱い（仕様書「サタスペのシートの値の扱い」「サタスペのコマに載せる文字」）', () => {
  it('書かれた値は、参照やパレットの書き方とぶつかる文字も、加工せずにコマに載せる', () => {
    const piece = importSheetPiece(
      satasupeSheet(
        withValueAt('weapons', [{ name: '《銃》{x}', aim: '7', notes: '1行目\n2行目' }]),
        withValueAt('karma', [{ name: ':カルマ&', talent: { name: 'ＡＢＣ', effect: '{効果}' } }])
      )
    );
    try {
      expect(findFieldOf(piece, '武器/《銃》{x}/特殊機能')?.value).toBe('1行目\n2行目');
      expect(elementOf(piece, 'カルマ').children[0].name).toBe(':カルマ&');
      expect(elementOf(piece, 'カルマ').children[0].children[0].value).toBe('ＡＢＣ\n効果:{効果}');
    } finally {
      piece.destroy();
    }
  });

  it.each([
    ['名前が数', withValueAt('base.name', 5)],
    ['表が配列でない', withValueAt('weapons', { name: '架空の銃' })],
    ['表の行がオブジェクトでない', withValueAt('outfits', ['架空の道具', 3, null])],
    ['異能がオブジェクトでない', withValueAt('karma', [{ name: '架空のカルマ', talent: '架空', price: 3 }])],
    ['印が配列', withValueAt('cond.body.value', ['3'])],
    ['趣味の番号が数', withValueAt('learned', [{ id: 12 }])],
    ['入れ子が途中で切れている', withValueAt('base.abl', 'なし')],
  ])('型の外れた値（%s）でも、取り込みは止まらず、サタスペのコマになる', (_case, change) => {
    const piece = importSheetPiece(satasupeSheet(change));
    try {
      expect(piece.chatPalette?.dicebot).toBe('Satasupe');
    } finally {
      piece.destroy();
    }
  });
});

describe('サタスペのコマの欄の設定（仕様書「サタスペの欄の項目の設定」「欄の設定の書き方」）', () => {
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

  it('リソースの欄の中の見出し「基本」はポップアップ表示、装備限界は単位「枠」', () => {
    expect(elementOf(piece, 'リソース/基本').getAttribute(DataElementAttribute.POPUP)).toBe('true');
    expect(findFieldOf(piece, '装備限界')!.getAttribute(DataElementAttribute.UNIT)).toBe('枠');
  });

  it('武器の欄は、アックスが表として描く', () => {
    expect(drawsAsTable(elementOf(piece, '武器'))).toBe(true);
  });
});

describe('サタスペの重傷の計算の欄（仕様書「サタスペの重傷の計算の欄」）', () => {
  let piece: GameCharacter;
  beforeEach(() => (piece = importSheetPiece(satasupeSheet())));
  afterEach(() => piece.destroy());

  it.each([
    [10, '0'],
    [6, '0'],
    [5, '1'],
    [1, '1'],
    [0, '1'],
  ])('今の値が %i なら、肉体重傷と精神重傷は %s（取り込んだ後に変えた値から計算する）', (current, expected) => {
    setCurrent(piece, '肉体点', current);
    setCurrent(piece, '精神点', current);
    expect(evaluateCalcElement(findFieldOf(piece, '肉体重傷')!)).toBe(expected);
    expect(evaluateCalcElement(findFieldOf(piece, '精神重傷')!)).toBe(expected);
  });

  it('肉体重傷と精神重傷は、それぞれの点だけから決まる', () => {
    setCurrent(piece, '肉体点', 5);
    setCurrent(piece, '精神点', 10);
    expect(evaluateCalcElement(findFieldOf(piece, '肉体重傷')!)).toBe('1');
    expect(evaluateCalcElement(findFieldOf(piece, '精神重傷')!)).toBe('0');
  });
});

describe('サタスペのパレットの参照（仕様書「サタスペのコマのチャットパレット」「サタスペの変数の見出しのかたまり」）', () => {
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

  it.each([
    [10, 10, '(3-0-0+0)R>=5[,1,13] 犯罪判定'],
    [5, 10, '(3-1-0+0)R>=5[,1,13] 犯罪判定'],
    [10, 5, '(3-0-1+0)R>=5[,1,13] 犯罪判定'],
    [5, 5, '(3-1-1+0)R>=5[,1,13] 犯罪判定'],
  ])(
    '肉体点 %i、精神点 %i なら、判定の行は %s になる（変数「重傷」が重傷の計算の欄を読む）',
    (body, mental, expected) => {
      setCurrent(piece, '肉体点', body);
      setCurrent(piece, '精神点', mental);
      expect(filledLineOf(piece, lineStartingWith(piece, '({犯罪}'))).toBe(expected);
    }
  );
});

describe('サタスペの判定と攻撃と表の行（仕様書「サタスペの判定の見出しのかたまり」「サタスペの攻撃の見出しのかたまり」「サタスペの表の見出しのかたまり」）', () => {
  let piece: GameCharacter;
  let system: GameSystemClass;
  beforeEach(async () => {
    piece = importSheetPiece(satasupeSheet());
    system = withFixedDice(await loadGameSystem('Satasupe'), [3]);
  });
  afterEach(() => piece.destroy());

  it('判定の行は、どれも本物のサタスペのダイスで振られ、重傷がなければ能力値の数だけ振る', async () => {
    // 環境値と天分値の 7 行、ダイス数の雛形、お酒の肉体判定、武器 3 つの命中判定（必殺値のある拳銃は 2 行）、命中判定の雛形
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

  it('必殺値のある武器は、必殺値で振る行と、必殺が出たら止める行がある', async () => {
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

  it('同じ名前の武器も、それぞれの行の命中で振れる', async () => {
    const other = importSheetPiece(
      satasupeSheet(
        withValueAt('weapons', [
          { name: 'トカレフ', aim: '7' },
          { name: 'トカレフ', aim: '9' },
        ])
      )
    );
    try {
      const hits = paletteLinesOf(other).filter((line) => line.includes('≪トカレフ'));
      const sent = [];
      for (const line of hits) sent.push((await sendLine(other, line, system)).sent);
      expect(sent).toEqual(['(4-0-0+0)R>=7[,1,13] ≪トカレフ≫命中判定', '(4-0-0+0)R>=9[,1,13] ≪トカレフ(2)≫命中判定']);
    } finally {
      other.destroy();
    }
  });

  it('名称に全角の英数字と改行のある武器も、行の名前で表のセルを読んで振れる', async () => {
    const other = importSheetPiece(
      satasupeSheet(withValueAt('weapons', [{ name: 'ＡＫ\n47', aim: '7', damage: '5' }]))
    );
    try {
      const hit = await sendLine(other, lineStartingWith(other, '({攻撃力}{重傷}+0)R>={武器/AK 47/命中}'), system);
      expect(hit.sent).toBe('(4-0-0+0)R>=7[,1,13] ≪AK 47≫命中判定');
      expect(hit.roll).toContain('難易度7');
      const damage = await sendLine(other, lineStartingWith(other, 'C({武器/AK 47/ダメージ})'), system);
      expect(resultNumberOf(damage.roll)).toBe('5');
    } finally {
      other.destroy();
    }
  });

  it('表の行は、どれも本物のサタスペのダイスで振られる', async () => {
    // リソース操作のかたまりのお酒の行（`NPCT :精神点+1LZ …`）は、表の行でないので除く
    const tables = paletteLinesOf(piece).filter((line) => /^[A-Za-z]+T [^:]*$/.test(line));
    expect(tables).toHaveLength(26);
    for (const line of tables) {
      const { roll } = await sendLine(piece, line, system);
      expect(roll, line).not.toBe('');
    }
  });
});

describe('サタスペのリソース操作の行（仕様書「サタスペのリソース操作の見出しのかたまり」）', () => {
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

  it.each([
    ['重傷でない', 7, 2, { 肉体点: 8, 精神点: 10, サイフ: 2 }],
    ['肉体の重傷', 5, 2, { 肉体点: 5, 精神点: 10, サイフ: 2 }],
    ['精神点が低い', 9, 0, { 肉体点: 10, 精神点: 10, サイフ: 2 }],
  ])(
    '睡眠は、精神点を快適度だけ、肉体点を重傷でなければ 1 回復し、最大値を超えない（%s）',
    async (_case, body, mental, expected) => {
      setCurrent(piece, '肉体点', body);
      setCurrent(piece, '精神点', mental);
      await sendLine(piece, lineStartingWith(piece, ':精神点+({快適度}-0)LZ'), system);
      expect(pointsOf(piece)).toEqual(expected);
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
