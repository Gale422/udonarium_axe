// ゆとシートのアリアンロッド2E の読み手の単体テスト。
// ゆとシートの記録から、値を記録が返したまま読み、スキルと誓約とコネクションの表の全部の行を読み、
// 自由記入の種族とスキルの取得元の言葉と右手と左手の合計の仕方の 3 つだけを加工する処理を確かめる。
import { toHalfWidth } from '@axe/core/util/string-util';
import type {
  Ar2eAbilityId,
  Ar2eCharacter,
  Ar2eCheckId,
  Ar2eHand,
  Ar2eHandedness,
  Ar2eSkill,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { readYtsheetAr2eCharacter } from '@axe/domain/character/import/system-profiles/ytsheet-ar2e/ytsheet-ar2e-reader';
import { YtsheetRecord } from '@axe/domain/character/import/ytsheet-record';
import { SheetChange, withoutKeys, withValues } from '@axe/testing/sheet-import/sheet-changes';
import {
  ar2eCharacterOf,
  EMPTY_HAND,
  HandItem,
  sheetWith,
  withHandedness,
  withHands,
  withRows,
  withSkills,
} from '@axe/testing/ytsheet-ar2e/ytsheet-ar2e-fixtures';

/** 書かれたまま読むかを見る値。前後の空白と、全角の数字と、改行を持つ */
const RAW_VALUE = ' ０７\n試しの値　';

/** 能力値の識別子と、ゆとシートの項目名に入る記号と、仕様書の能力値の名前 */
const ABILITIES: readonly (readonly [Ar2eAbilityId, string, string])[] = [
  ['str', 'Str', '筋力'],
  ['dex', 'Dex', '器用'],
  ['agi', 'Agi', '敏捷'],
  ['int', 'Int', '知力'],
  ['sen', 'Sen', '感知'],
  ['mnd', 'Mnd', '精神'],
  ['luk', 'Luk', '幸運'],
];

/** 特殊な判定の識別子と、ゆとシートの項目名に入る記号と、仕様書の判定の名前 */
const SPECIAL_CHECKS: readonly (readonly [Ar2eCheckId, string, string])[] = [
  ['trapDetect', 'TrapDetect', 'トラップ探知'],
  ['trapRelease', 'TrapRelease', 'トラップ解除'],
  ['dangerDetect', 'DangerDetect', '危険感知'],
  ['enemyLore', 'EnemyLore', 'エネミー識別'],
  ['appraisal', 'Appraisal', 'アイテム鑑定'],
  ['magic', 'Magic', '魔術判定'],
  ['song', 'Song', '呪歌判定'],
  ['alchemy', 'Alchemy', '錬金術判定'],
];

/** 判定の識別子と、ゆとシートの項目名に入る記号と、仕様書の判定の名前。能力値の判定は能力値の記号 */
const CHECKS: readonly (readonly [Ar2eCheckId, string, string])[] = [
  ...ABILITIES.map(([id, key, word]) => [id, key, `${word}判定`] as const),
  ...SPECIAL_CHECKS,
];

/** 1 つの値の項目。シートの言葉と、ゆとシートの項目名と、読んだキャラクターの値の道筋 */
const SINGLE_VALUE_ITEMS: readonly (readonly [string, string, string])[] = [
  ['HP', 'hpTotal', 'resources.hp'],
  ['MP', 'mpTotal', 'resources.mp'],
  ['フェイト', 'fateTotal', 'resources.fate'],
  ['フェイト使用上限', 'fateLimit', 'resources.fateLimit'],
  ...ABILITIES.flatMap(([id, key, word]) => [
    [`${word}基本値`, `stt${key}Base`, `abilities.${id}.base`] as const,
    [word, `stt${key}Total`, `abilities.${id}.bonus`] as const,
  ]),
  ...CHECKS.flatMap(([id, key, word]) => [
    [`${word}ダイス`, `roll${key}Dice`, `checks.${id}.dice`] as const,
    [word, `roll${key}`, `checks.${id}.modifier`] as const,
  ]),
  ['命中ダイス', 'battleDiceAcc', 'battle.accuracy.dice'],
  ['命中', 'battleTotalAcc', 'battle.accuracy.total'],
  ['右手命中', 'battleTotalAccR', 'battle.accuracy.right'],
  ['左手命中', 'battleTotalAccL', 'battle.accuracy.left'],
  ['攻撃ダイス', 'battleDiceAtk', 'battle.attack.dice'],
  ['攻撃力', 'battleTotalAtk', 'battle.attack.total'],
  ['右手攻撃力', 'battleTotalAtkR', 'battle.attack.right'],
  ['左手攻撃力', 'battleTotalAtkL', 'battle.attack.left'],
  ['回避ダイス', 'battleDiceEva', 'battle.evasion.dice'],
  ['回避', 'battleTotalEva', 'battle.evasion.modifier'],
  ['物理防御力', 'battleTotalDef', 'battle.physicalDefense'],
  ['魔法防御力', 'battleTotalMDef', 'battle.magicalDefense'],
  ['行動値', 'battleTotalIni', 'battle.initiative'],
  ['移動力', 'battleTotalMove', 'battle.movement'],
  ['右手の名前', 'armamentHandRName', 'hands.right.name'],
  ['右手の種別', 'armamentHandRType', 'hands.right.type'],
  ['右手の攻撃力', 'armamentHandRAtk', 'hands.right.attack'],
  ['左手の名前', 'armamentHandLName', 'hands.left.name'],
  ['左手の種別', 'armamentHandLType', 'hands.left.type'],
  ['左手の攻撃力', 'armamentHandLAtk', 'hands.left.attack'],
  ['所持金', 'moneyTotal', 'belongings.money'],
  ['携行品・所持品の内容', 'items', 'belongings.content'],
  ['PL', 'playerName', 'profile.player'],
  ['CL', 'level', 'profile.level'],
  ['種族', 'race', 'profile.race'],
  ['性別', 'gender', 'profile.gender'],
  ['年齢', 'age', 'profile.age'],
  ['メインクラス', 'classMain', 'profile.mainClass'],
  ['サポートクラス', 'classSupport', 'profile.supportClass'],
  ['称号クラス', 'classTitle', 'profile.titleClass'],
  ['所属ギルド', 'guildName', 'profile.guild'],
  ['容姿・経歴・その他メモ', 'freeNote', 'profile.note'],
  ['参照元', 'sheetURL', 'sheetUrl'],
];

/**
 * 1 つの値の項目の表に入れない、キャラクターの一番上の値の名前。
 * 装備の表はどのシートでも空の文字で、合計の仕方は右手の命中でも変わるため
 */
const NOT_SINGLE_VALUE_FIELDS: readonly string[] = ['equipment', 'handedness'];

/** アリアンロッド2E のキャラクターの形の、一番上の値の名前 */
const CHARACTER_FIELDS: readonly string[] = [
  'resources',
  'abilities',
  'checks',
  'battle',
  'hands',
  'handedness',
  'equipment',
  'skills',
  'belongings',
  'geises',
  'connections',
  'profile',
  'sheetUrl',
];

/** スキルの表の列と、読んだスキルの値の名前 */
const SKILL_COLUMNS: readonly (readonly [string, keyof Ar2eSkill])[] = [
  ['Name', 'name'],
  ['Type', 'source'],
  ['Category', 'category'],
  ['Lv', 'level'],
  ['Timing', 'timing'],
  ['Roll', 'check'],
  ['Target', 'target'],
  ['Range', 'range'],
  ['Cost', 'cost'],
  ['Reqd', 'requirement'],
  ['Note', 'effect'],
];

/** 誓約の表の列と、読んだ誓約の値の名前 */
const GEIS_COLUMNS: readonly (readonly [string, string])[] = [
  ['Name', 'name'],
  ['Cost', 'growth'],
  ['Note', 'note'],
];

/** コネクションの表の列と、読んだコネクションの値の名前 */
const CONNECTION_COLUMNS: readonly (readonly [string, string])[] = [
  ['Name', 'name'],
  ['Relation', 'relation'],
  ['Note', 'note'],
];

/** 欄がどれも空の文字の、装備の表の行 */
const BLANK_EQUIPMENT_ROW = { attack: '', physicalDefense: '', magicalDefense: '' };

/** 期待値と引数の並びの組 */
type Case<Expected, Params extends readonly unknown[]> = { name?: string; expected: Expected; params: Params };

/** スキルの取得元の記号の組。期待値は取得元の言葉で、引数は取得元の記号 */
type SkillSourceCase = Case<string, readonly [type: string]>;

/** 種族の組。期待値は種族の名前で、引数は種族の項目 race の値と、自由記入の種族の項目 raceFree の値（null なら項目を消す） */
type RaceCase = Case<string, readonly [race: string, raceFree: string | null]>;

/** 手の組。期待値は読んだ右手と左手で、引数は右手と左手に持つもの */
type HandsCase = Case<{ right: Ar2eHand; left: Ar2eHand }, readonly [right: HandItem, left: HandItem]>;

/** 合計の仕方の組。期待値は合計の仕方で、引数は合計の仕方の番号と右手の命中（null なら項目を消す） */
type HandednessCase = Case<Ar2eHandedness, readonly [code: string | null, accuracyRight: string | null]>;

/**
 * 架空のシートに変える道具をかけて、読み替えのない記録で、アリアンロッド2E のキャラクターに読む。
 *
 * @param changes 変える道具（かける順）
 * @returns アリアンロッド2E のキャラクター
 */
const read = (...changes: SheetChange[]): Ar2eCharacter => ar2eCharacterOf(sheetWith(...changes));

/**
 * 架空のシートに変える道具をかけて、全角の英数字と記号を半角にする読み替えをかけた記録で、アリアンロッド2E のキャラクターに読む。
 *
 * @param changes 変える道具（かける順）
 * @returns アリアンロッド2E のキャラクター
 */
const readConverted = (...changes: SheetChange[]): Ar2eCharacter =>
  readYtsheetAr2eCharacter(new YtsheetRecord(sheetWith(...changes)).convertedBy(toHalfWidth));

/**
 * キャラクターの、1 つの値の項目の表に入る値を、点で区切った値の名前と値の組にする。
 * 入れ子のオブジェクトはたどり、配列と、一番上の装備の表と合計の仕方は読まない。
 *
 * @param value キャラクターか、その中のオブジェクト
 * @param prefix 値の名前の頭に付ける道筋
 * @returns 値の名前と値の組
 */
function leafValuesOf(value: object, prefix = ''): Record<string, unknown> {
  const leaves: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    const name = `${prefix}${key}`;
    if (Array.isArray(child) || (prefix === '' && NOT_SINGLE_VALUE_FIELDS.includes(key))) continue;
    if (child !== null && typeof child === 'object') {
      Object.assign(leaves, leafValuesOf(child, `${name}.`));
    } else {
      leaves[name] = child;
    }
  }
  return leaves;
}

/**
 * 架空のシートに変える道具をかけて読み、土台のシートを読んだ時と違う、1 つの値の項目の表に入る値を、値の名前と値の組にする。
 * 土台のシートを読んだ時にだけある値は、値を undefined にして入れる。
 *
 * @param changes 変える道具（かける順）
 * @returns 土台のシートを読んだ時と違う値の名前と値の組
 */
function changedLeafValuesOf(...changes: SheetChange[]): Record<string, unknown> {
  const base = leafValuesOf(read());
  const changed = leafValuesOf(read(...changes));
  const differences: Record<string, unknown> = {};
  for (const name of new Set([...Object.keys(base), ...Object.keys(changed)])) {
    if (base[name] !== changed[name]) differences[name] = changed[name];
  }
  return differences;
}

/**
 * キャラクターの、点で区切った道筋の値を読む。
 *
 * @param character アリアンロッド2E のキャラクター
 * @param path 値の道筋（例: `battle.accuracy.right`）
 * @returns 道筋の値
 */
const valueAt = (character: Ar2eCharacter, path: string): unknown =>
  path.split('.').reduce<unknown>((value, key) => (value as Record<string, unknown>)[key], character);

/**
 * 表の列ごとに、その列だけに書かれたまま読むかを見る値を書いた 1 行の表の組を作る。
 *
 * @param prefix 表の項目名の頭
 * @param countItem 行の数の項目名
 * @param columns 表の列と、読んだ行の値の名前
 * @returns 名前と、読んだ行の並びと、架空のシートを変える道具の組の並び
 */
const rowColumnCasesOf = (prefix: string, countItem: string, columns: readonly (readonly [string, string])[]) => {
  const blank = Object.fromEntries(columns.map(([, field]) => [field, '']));
  return columns.map(([column, field]) => ({
    name: `列 ${column} を ${field} に`,
    expected: [{ ...blank, [field]: RAW_VALUE }],
    params: [withRows(prefix, countItem, [{ [column]: RAW_VALUE }])],
  }));
};

/**
 * スキルの表を、取得元を書いた 1 行だけにしたシートを読み、そのスキルの取得元を取り出す。
 *
 * @param type 取得元の値（`skill1Type` の値）
 * @param changes 架空のシートをさらに変える道具（かける順）
 * @returns スキルの取得元
 */
const sourceOf = (type: string, ...changes: SheetChange[]): string =>
  read(withSkills({ Name: '試しの技', Type: type }), ...changes).skills[0].source;

/**
 * 種族と自由記入の種族を書いたシートを読み、種族の名前を取り出す。
 *
 * @param race 種族の項目 race の値
 * @param raceFree 自由記入の種族の項目 raceFree の値。null なら項目を消す
 * @returns 種族の名前
 */
const raceOf = (race: string, raceFree: string | null): string =>
  read(withValues({ race }), raceFree === null ? withoutKeys('raceFree') : withValues({ raceFree })).profile.race;

/**
 * 右手の命中を置き換える道具を作る。
 *
 * @param accuracyRight 右手の命中。null なら項目を消す
 * @returns 架空のシートを変える道具
 */
const withAccuracyRight = (accuracyRight: string | null): SheetChange =>
  accuracyRight === null ? withoutKeys('battleTotalAccR') : withValues({ battleTotalAccR: accuracyRight });

/**
 * 合計の仕方の番号と右手の命中を書いたシートを読み、右手と左手の合計の仕方を取り出す。
 *
 * @param code 合計の仕方の番号。null なら項目を消す
 * @param accuracyRight 右手の命中。null なら項目を消す
 * @returns 右手と左手の合計の仕方
 */
const handednessOf = (code: string | null, accuracyRight: string | null): Ar2eHandedness =>
  read(withHandedness(code), withAccuracyRight(accuracyRight)).handedness;

/**
 * 名前と種別と攻撃力に同じ値を書いた、手に持つものを作る。
 *
 * @param value 書く値
 * @returns 手に持つもの
 */
const handItemOf = (value: string): HandItem => ({ Name: value, Type: value, Atk: value });

/**
 * 名前と種別と攻撃力が同じ値の、読んだ手を作る。
 *
 * @param value 値
 * @returns 読んだ手
 */
const handOf = (value: string): Ar2eHand => ({ name: value, type: value, attack: value });

/**
 * 両手に同じ値を書いた手の組を作る。
 *
 * @param name 組の名前
 * @param value 両手の名前と種別と攻撃力に書く値
 * @returns 手の組
 */
const sameHandsCaseOf = (name: string, value: string): HandsCase => ({
  name,
  expected: { right: handOf(value), left: handOf(value) },
  params: [handItemOf(value), handItemOf(value)],
});

describe('キャラクターシートのゲームデータ（アリアンロッド2E の仕様書「キャラクターシートのゲームデータ」「リソースのセクション」「能力値のセクション」「判定のセクション」「戦闘のセクション」「携行品・所持品のセクション」「プロフィールのセクション」）', () => {
  it('1 つの値の項目の表は、81 の項目を、ゆとシートの項目名も値の道筋も重ねずに持つ', () => {
    expect(SINGLE_VALUE_ITEMS).toHaveLength(81);
    expect(new Set(SINGLE_VALUE_ITEMS.map(([, item]) => item)).size).toBe(81);
    expect(new Set(SINGLE_VALUE_ITEMS.map(([, , path]) => path)).size).toBe(81);
  });

  it('読んだキャラクターの表でない値の葉は、1 つの値の項目の表の値の道筋とちょうど同じ', () => {
    const actual = Object.keys(leafValuesOf(read())).sort();
    expect(actual).toEqual(SINGLE_VALUE_ITEMS.map(([, , path]) => path).sort());
  });

  it.each(
    SINGLE_VALUE_ITEMS.map(([word, item, path]) => ({
      name: `${item} の「${word}」の値を ${path} に`,
      expected: { [path]: RAW_VALUE },
      params: [withValues({ [item]: RAW_VALUE })],
    }))
  )('項目 $name、書かれたまま置き、ほかの値は変えない（間違えやすいケース）', ({ expected, params }) => {
    const actual = changedLeafValuesOf(...params);
    expect(actual).toStrictEqual(expected);
  });

  it.each(
    SINGLE_VALUE_ITEMS.map(([word, item, path]) => ({
      name: `「${word}」の項目 ${item}`,
      expected: '',
      params: [item, path] as const,
    }))
  )('$name がないシートの値は空の文字（エラーケース）', ({ expected, params: [item, path] }) => {
    const actual = valueAt(read(withoutKeys(item)), path);
    expect(actual).toBe(expected);
  });

  it.each(
    SPECIAL_CHECKS.map(([id, key, word]) => ({
      name: `「${word}」のダイス数の項目 roll${key}Dice`,
      expected: '',
      params: [id, key] as const,
    }))
  )(
    '$name がないシートは、元の能力値の判定のダイス数と足すダイス数があっても補わずに、ダイス数を空の文字にする（間違えやすいケース）',
    ({ expected, params: [id, key] }) => {
      const actual = read(withoutKeys(`roll${key}Dice`), withValues({ [`roll${key}DiceAdd`]: '1' })).checks[id].dice;
      expect(actual).toBe(expected);
    }
  );

  it.each<Case<readonly unknown[], SheetChange[]>>([
    { name: '携行品・所持品の内容のある土台のシート', expected: [], params: [] },
    { name: '携行品・所持品の内容のないシート', expected: [], params: [withoutKeys('items')] },
  ])('$name の所持品の表は空の並び（代表的な値）', ({ expected, params }) => {
    const actual = read(...params).belongings.items;
    expect(actual).toEqual(expected);
  });
});

describe('スキルのセクション（アリアンロッド2E の仕様書「スキルのセクション」）', () => {
  /** 取得元の記号と、ゆとシートの作成画面の選択肢の言葉の全部 */
  const SKILL_SOURCE_CASES: readonly SkillSourceCase[] = [
    { expected: '一般', params: ['general'] },
    { expected: '種族', params: ['race'] },
    { expected: '流派', params: ['style'] },
    { expected: '天恵', params: ['faith'] },
    { expected: '誓約', params: ['geis'] },
    { expected: '他スキル', params: ['add'] },
    { expected: 'パワー(共通)', params: ['power'] },
    { expected: '異才', params: ['another'] },
  ];

  it('スキルの表の列は 11 で、読んだスキルの値の名前とちょうど同じ', () => {
    expect(SKILL_COLUMNS).toHaveLength(11);
    expect(Object.keys(read().skills[0]).sort()).toEqual(SKILL_COLUMNS.map(([, field]) => field).sort());
  });

  it.each(rowColumnCasesOf('skill', 'skillNum', SKILL_COLUMNS))(
    'スキルの表の$name、書かれたまま置き、ほかの値は空の文字にする（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = read(...params).skills;
      expect(actual).toEqual(expected);
    }
  );

  it('名前と全部の値が空の行も含めて、全部の行をシートの順に読む', () => {
    const character = read(withSkills({ Name: '試しの技A' }, {}, { Timing: 'メジャー' }, { Name: '試しの技B' }));
    expect(character.skills.map((skill) => [skill.name, skill.timing])).toEqual([
      ['試しの技A', ''],
      ['', ''],
      ['', 'メジャー'],
      ['試しの技B', ''],
    ]);
  });

  it('取得元の記号の表の 8 つを、重ねずに全部当てる', () => {
    expect(new Set(SKILL_SOURCE_CASES.map(({ params: [type] }) => type)).size).toBe(8);
  });

  it.each(SKILL_SOURCE_CASES)('取得元の記号 $params の取得元は「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = sourceOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<Case<string, [string, ...SheetChange[]]>>([
    {
      name: 'メインクラスと CL1 のメインクラスのあるシートの取得元の記号 power',
      expected: 'パワー(共通)',
      params: ['power', withValues({ classMain: 'ウォーリア', classMainLv1: 'ウォーリア' })],
    },
  ])('$name の取得元は、クラスの名前を添えずに「$expected」（間違えやすいケース）', ({ expected, params }) => {
    const actual = sourceOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<SkillSourceCase>([{ expected: 'パワー(共通)', params: ['ｐｏｗｅｒ'] }])(
    '半角にする読み替えをかけた記録では、全角の取得元 $params の取得元は「$expected」（特殊ケース）',
    ({ expected, params: [type] }) => {
      const actual = readConverted(withSkills({ Name: '試しの技', Type: type })).skills[0].source;
      expect(actual).toBe(expected);
    }
  );

  it.each<SkillSourceCase>([
    // 「取得元が記号と書かれたまま同じ」を破る（クラスの名前）
    { expected: 'アコライト', params: ['アコライト'] },
    // 「取得元が記号と書かれたまま同じ」を破る（空の文字）
    { expected: '', params: [''] },
    // 「取得元が記号と書かれたまま同じ」を破る（頭に半角の空白）
    { expected: ' general', params: [' general'] },
    // 「取得元が記号と書かれたまま同じ」を破る（大文字）
    { expected: 'General', params: ['General'] },
    // 「取得元が記号と書かれたまま同じ」を破る（読み替えのない全角の英字）
    { expected: 'ｇｅｎｅｒａｌ', params: ['ｇｅｎｅｒａｌ'] },
  ])('記号でない取得元 $params の取得元は、書かれたままの「$expected」（エラーケース）', ({ expected, params }) => {
    const actual = sourceOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<Case<string, readonly [cost: string]>>([
    { expected: '04', params: ['04'] },
    { expected: ' 0', params: [' 0'] },
    { expected: '４', params: ['４'] },
  ])('コスト $params のスキルのコストは、書かれたまま「$expected」（間違えやすいケース）', ({ expected, params }) => {
    const actual = read(withSkills({ Name: '試しの技', Cost: params[0] })).skills[0].cost;
    expect(actual).toBe(expected);
  });
});

describe('誓約のセクション（アリアンロッド2E の仕様書「誓約のセクション」）', () => {
  it.each(rowColumnCasesOf('geis', 'geisNum', GEIS_COLUMNS))(
    '誓約の表の$name、書かれたまま置き、ほかの値は空の文字にする（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = read(...params).geises;
      expect(actual).toEqual(expected);
    }
  );

  it('名前が空でほかの値のある行も、名前と全部の値が空の行も、シートの順に読む', () => {
    const character = read(
      withRows('geis', 'geisNum', [{ Name: '試しの誓約', Cost: '5', Note: '試しの束縛' }, { Cost: '3' }, {}])
    );
    expect(character.geises).toEqual([
      { name: '試しの誓約', growth: '5', note: '試しの束縛' },
      { name: '', growth: '3', note: '' },
      { name: '', growth: '', note: '' },
    ]);
  });

  it('行の数は、geisNum がなければ geisesNum を読む', () => {
    const character = read(withRows('geis', 'geisesNum', [{ Name: '試しの誓約' }]), withoutKeys('geisNum'));
    expect(character.geises.map((geis) => geis.name)).toEqual(['試しの誓約']);
  });
});

describe('コネクションのセクション（アリアンロッド2E の仕様書「コネクションのセクション」）', () => {
  it.each(rowColumnCasesOf('connection', 'connectionNum', CONNECTION_COLUMNS))(
    'コネクションの表の$name、書かれたまま置き、ほかの値は空の文字にする（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = read(...params).connections;
      expect(actual).toEqual(expected);
    }
  );

  it('名前が空でほかの値のある行も、名前と全部の値が空の行も、シートの順に読む', () => {
    const character = read(
      withRows('connection', 'connectionNum', [
        { Name: '試しの相手', Relation: '友人', Note: '幼なじみ' },
        { Relation: '師匠' },
        {},
      ])
    );
    expect(character.connections).toEqual([
      { name: '試しの相手', relation: '友人', note: '幼なじみ' },
      { name: '', relation: '師匠', note: '' },
      { name: '', relation: '', note: '' },
    ]);
  });

  it('行の数は、connectionNum がなければ connectionsNum を読む', () => {
    const character = read(
      withRows('connection', 'connectionsNum', [{ Name: '試しの相手' }]),
      withoutKeys('connectionNum')
    );
    expect(character.connections.map((connection) => connection.name)).toEqual(['試しの相手']);
  });
});

describe('プロフィールのセクション（アリアンロッド2E の仕様書「プロフィールのセクション」）', () => {
  it.each<RaceCase>([
    { expected: '機械人形', params: ['free', '機械人形'] },
    { expected: 'ヒューリン', params: ['ヒューリン', '機械人形'] },
  ])('種族と自由記入の種族が $params のシートの種族は「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = raceOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<RaceCase>([{ name: '種族が free で自由記入の種族の項目がない', expected: '', params: ['free', null] }])(
    '$name シートの種族は空の文字（特殊ケース）',
    ({ expected, params }) => {
      const actual = raceOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<RaceCase>([
    { expected: 'Free', params: ['Free', '機械人形'] },
    { expected: ' free', params: [' free', '機械人形'] },
    { expected: 'free ', params: ['free ', '機械人形'] },
    { expected: 'ｆｒｅｅ', params: ['ｆｒｅｅ', '機械人形'] },
  ])(
    '種族と自由記入の種族が $params のシートの種族は、書かれたまま free でないので「$expected」（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = raceOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<RaceCase>([{ expected: '機械人形', params: ['ｆｒｅｅ', '機械人形'] }])(
    '半角にする読み替えをかけた記録では、種族と自由記入の種族が $params のシートの種族は「$expected」（特殊ケース）',
    ({ expected, params: [race, raceFree] }) => {
      const actual = readConverted(withValues({ race, raceFree })).profile.race;
      expect(actual).toBe(expected);
    }
  );
});

describe('基本の項目（アリアンロッド2E の仕様書「基本の項目」）', () => {
  it.each<Case<string, readonly [sheetUrl: string]>>([
    {
      expected: 'https://yutorize.work/ytsheet/ar2e/?id=test0001',
      params: ['https://yutorize.work/ytsheet/ar2e/?id=test0001'],
    },
  ])(
    'シートのアドレスの項目 sheetURL が $params のシートのアドレスは「$expected」（代表的な値）',
    ({ expected, params }) => {
      const actual = read(withValues({ sheetURL: params[0] })).sheetUrl;
      expect(actual).toBe(expected);
    }
  );

  it.each<Case<string, readonly [sheetUrl: string]>>([
    {
      expected: 'https://yutorize.work/ytsheet/ar2e/?id=test0001&amp;mode=json',
      params: ['https://yutorize.work/ytsheet/ar2e/?id=test0001&amp;mode=json'],
    },
  ])(
    'シートのアドレスの項目 sheetURL が $params のシートのアドレスは、HTML の書き方を戻さずに「$expected」（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = read(withValues({ sheetURL: params[0] })).sheetUrl;
      expect(actual).toBe(expected);
    }
  );

  it('キャラクターの一番上の値は、キャラクターの形の 13 の名前とちょうど同じで、名前と発言の色を持たない', () => {
    expect(CHARACTER_FIELDS).toHaveLength(13);
    expect(Object.keys(read()).sort()).toEqual([...CHARACTER_FIELDS].sort());
  });
});

describe('武器を持つ手（アリアンロッド2E の仕様書「武器を持つ手」）', () => {
  /**
   * 右手と左手に持つものを置き換えたシートを読み、右手と左手を取り出す。
   *
   * @param right 右手に持つもの
   * @param left 左手に持つもの
   * @returns 読んだ右手と左手
   */
  const handsOf = (right: HandItem, left: HandItem) => read(withHands(right, left)).hands;

  it.each<HandsCase>([
    {
      name: '右手に種別のある武器、左手に攻撃力のない盾',
      expected: {
        right: { name: '試しの剣', type: '片手剣', attack: '7' },
        left: { name: '試しの盾', type: '盾', attack: '' },
      },
      params: [
        { Name: '試しの剣', Type: '片手剣', Atk: '7' },
        { Name: '試しの盾', Type: '盾' },
      ],
    },
  ])(
    '$name を持つシートの手は、右手と左手の項目を取り違えずに書かれたまま置く（代表的な値）',
    ({ expected, params }) => {
      const actual = handsOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<HandsCase>([sameHandsCaseOf('「0」', '0'), sameHandsCaseOf('空の文字', '')])(
    '両手の名前と種別と攻撃力に$name を書いたシートの手は、書かれたまま置く（境界値）',
    ({ expected, params }) => {
      const actual = handsOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<HandsCase>([
    sameHandsCaseOf('「―」', '―'),
    sameHandsCaseOf('「ー」', 'ー'),
    sameHandsCaseOf('「-」', '-'),
    sameHandsCaseOf('半角の空白', ' '),
    sameHandsCaseOf('「CL+8」', 'CL+8'),
  ])(
    '両手の名前と種別と攻撃力に$name を書いたシートの手は、書かれたまま置く（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = handsOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<HandsCase>([
    {
      name: '何も持たない両手',
      expected: { right: handOf(''), left: handOf('') },
      params: [EMPTY_HAND, EMPTY_HAND],
    },
  ])('$name のシートの手は、名前と種別と攻撃力を空の文字にする（エラーケース）', ({ expected, params }) => {
    const actual = handsOf(...params);
    expect(actual).toEqual(expected);
  });
});

describe('合計の仕方（アリアンロッド2E の仕様書「合計の仕方」）', () => {
  /** 右手の命中が 10 進の数のシートの、合計の仕方の番号の表の全部 */
  const HANDEDNESS_CASES: readonly HandednessCase[] = [
    { expected: '合計しない', params: ['1', '5'] },
    { expected: '両手を合計', params: ['2', '5'] },
    { expected: '命中のみ合計', params: ['3', '5'] },
    { expected: '全部表示', params: ['4', '5'] },
  ];

  it('合計の仕方の番号の表の 4 つを、番号も合計の仕方も重ねずに全部当てる', () => {
    expect(new Set(HANDEDNESS_CASES.map(({ params: [code] }) => code)).size).toBe(4);
    expect(new Set(HANDEDNESS_CASES.map(({ expected }) => expected)).size).toBe(4);
  });

  it.each(HANDEDNESS_CASES)(
    '合計の仕方の番号と右手の命中が $params のシートの合計の仕方は「$expected」（代表的な値）',
    ({ expected, params }) => {
      const actual = handednessOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<HandednessCase>([
    { name: '右手の命中が「0」', expected: '命中のみ合計', params: ['3', '0'] },
    { name: '右手の命中が「-3」', expected: '命中のみ合計', params: ['3', '-3'] },
    { name: '右手の命中が「+2」', expected: '命中のみ合計', params: ['3', '+2'] },
    { name: '右手の命中が「.5」', expected: '命中のみ合計', params: ['3', '.5'] },
    { name: '右手の命中が「5.」', expected: '命中のみ合計', params: ['3', '5.'] },
    { name: '右手の命中が前後に半角の空白のある「5」', expected: '命中のみ合計', params: ['3', ' 5 '] },
    {
      name: '右手の命中が 1 の後ろに 0 を 400 個並べた数',
      expected: '命中のみ合計',
      params: ['3', `1${'0'.repeat(400)}`],
    },
  ])(
    '$name で、合計の仕方の番号が「3」のシートの合計の仕方は、番号のとおり「$expected」（境界値）',
    ({ expected, params }) => {
      const actual = handednessOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<HandednessCase>([
    { name: '右手の命中の項目がない', expected: '両手を合計', params: ['4', null] },
    { name: '右手の命中が空の文字', expected: '両手を合計', params: ['4', ''] },
    { name: '右手の命中が「-」', expected: '両手を合計', params: ['4', '-'] },
    { name: '右手の命中が「abc」', expected: '両手を合計', params: ['4', 'abc'] },
    { name: '右手の命中が「1e3」', expected: '両手を合計', params: ['4', '1e3'] },
  ])(
    '$name で、合計の仕方の番号が「4」のシートの合計の仕方は、番号に関わらず「$expected」（特殊ケース）',
    ({ expected, params }) => {
      const actual = handednessOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<HandednessCase>([
    { name: '読み替えのない全角の右手の命中「５」', expected: '両手を合計', params: ['4', '５'] },
  ])(
    '$name で、合計の仕方の番号が「4」のシートの合計の仕方は、番号に関わらず「$expected」（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = handednessOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<HandednessCase>([
    { name: '全角の番号「２」と全角の右手の命中「５」', expected: '両手を合計', params: ['２', '５'] },
  ])(
    '半角にする読み替えをかけた記録では、$name のシートの合計の仕方は「$expected」（特殊ケース）',
    ({ expected, params: [code, accuracyRight] }) => {
      const actual = readConverted(withHandedness(code), withAccuracyRight(accuracyRight)).handedness;
      expect(actual).toBe(expected);
    }
  );

  it.each<HandednessCase>([
    // 「番号が表にある」を破る（空の文字）
    { name: '番号が空の文字', expected: '合計しない', params: ['', '5'] },
    // 「番号が表にある」を破る（項目がない）
    { name: '番号の項目がない', expected: '合計しない', params: [null, '5'] },
    // 「番号が表にある」を破る（下の端のすぐ外）
    { name: '番号が「0」', expected: '合計しない', params: ['0', '5'] },
    // 「番号が表にある」を破る（上の端のすぐ外）
    { name: '番号が「5」', expected: '合計しない', params: ['5', '5'] },
    // 「番号が表と書かれたまま同じ」を破る（頭に 0）
    { name: '番号が「02」', expected: '合計しない', params: ['02', '5'] },
    // 「番号が表と書かれたまま同じ」を破る（頭に半角の空白）
    { name: '番号が頭に半角の空白のある「2」', expected: '合計しない', params: [' 2', '5'] },
    // 「番号が表と書かれたまま同じ」を破る（小数の書き方）
    { name: '番号が「2.0」', expected: '合計しない', params: ['2.0', '5'] },
    // 「番号が表と書かれたまま同じ」を破る（合計の仕方の言葉）
    { name: '番号が「both」', expected: '合計しない', params: ['both', '5'] },
    // 「番号が表と書かれたまま同じ」を破る（読み替えのない全角の数字）
    { name: '番号が全角の「２」', expected: '合計しない', params: ['２', '5'] },
  ])('$name で、右手の命中が「5」のシートの合計の仕方は「$expected」（エラーケース）', ({ expected, params }) => {
    const actual = handednessOf(...params);
    expect(actual).toBe(expected);
  });
});

describe('キャラクター保管所の「CL」を含む装備の値（アリアンロッド2E の仕様書「キャラクター保管所の「CL」を含む装備の値」）', () => {
  /** 8 つの行の 3 つの列の 24 の欄がどれも空の文字の装備の表 */
  const BLANK_EQUIPMENT = {
    right: BLANK_EQUIPMENT_ROW,
    left: BLANK_EQUIPMENT_ROW,
    head: BLANK_EQUIPMENT_ROW,
    body: BLANK_EQUIPMENT_ROW,
    support: BLANK_EQUIPMENT_ROW,
    accessory: BLANK_EQUIPMENT_ROW,
    skill: BLANK_EQUIPMENT_ROW,
    other: BLANK_EQUIPMENT_ROW,
  };

  it.each<Case<typeof BLANK_EQUIPMENT, SheetChange[]>>([
    {
      name: '土台のシート',
      expected: BLANK_EQUIPMENT,
      params: [],
    },
  ])('$name の装備の表は、24 の欄がどれも空の文字（代表的な値）', ({ expected, params }) => {
    const actual = read(...params).equipment;
    expect(actual).toEqual(expected);
  });

  it.each<Case<typeof BLANK_EQUIPMENT, SheetChange[]>>([
    {
      name: '右手の攻撃力に「CL+8」を書いたシート',
      expected: BLANK_EQUIPMENT,
      params: [withHands({ Name: '試しの剣', Type: '片手剣', Atk: 'CL+8' }, EMPTY_HAND)],
    },
  ])('$name の装備の表は、24 の欄がどれも空の文字（間違えやすいケース）', ({ expected, params }) => {
    const actual = read(...params).equipment;
    expect(actual).toEqual(expected);
  });
});
