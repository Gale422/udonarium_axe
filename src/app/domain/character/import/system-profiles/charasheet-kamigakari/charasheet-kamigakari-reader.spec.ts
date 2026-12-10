// 保管所の神我狩の読み手の単体テスト。
// 保管所の記録から、値を記録が返したまま読み、表の全部の行を読み、種族の型と称号のタイプと武器の用法とカテゴリの
// 隠れた欄の番号を保管所の選択肢の表で言葉にし、武器の装備を番号でチェックの有無にする処理を確かめる。
import type { KamigakariCharacter } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import {
  ARMS_TABLE_COLUMNS,
  BASE_ARMS,
  charasheetKamigakariCharacterOf,
  CONNECTION_TABLE_COLUMNS,
  ITEM_TABLE_COLUMNS,
  kamigakariCharasheet,
  SKILL_TABLE_COLUMNS,
} from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';
import { type SheetChange, type SheetData, withTable, withValues } from '@axe/testing/sheet-import/sheet-changes';

/** 書かれたまま読むかを見る値。前後の空白と、全角の数字と、改行（CRLF）を持つ */
const RAW_VALUE = ' ０７\r\n試しの値　';

/** 架空のシートの土台を読んだ神我狩のキャラクター */
const BASE_CHARACTER: KamigakariCharacter = {
  life: '30',
  initiative: '13',
  movement: '6',
  fullMovement: '18',
  armor: '4',
  barrier: '2',
  abilities: {
    body: { base: '9', check: '10' },
    agility: { base: '7', check: '8' },
    intellect: { base: '5', check: '5' },
    spirit: { base: '6', check: '7' },
    luck: { base: '5', check: '5' },
  },
  battle: {
    accuracy: '9',
    evasion: '8',
    activation: '5',
    resistance: '6',
    insight: '5',
    physicalDamage: '5',
    magicalDamage: '3',
  },
  dualAttack: { accuracy: '10', damage: '8' },
  weapons: [
    {
      name: '試しの刀',
      equipped: true,
      grip: '片手',
      category: '肉弾/剣',
      range: '近接',
      target: '1体',
      resist: '',
      accuracy: '10',
      damage: '7',
      notes: '',
    },
    {
      name: '試しの短刀',
      equipped: true,
      grip: '片手',
      category: '肉弾/剣',
      range: '近接',
      target: '1体',
      resist: '',
      accuracy: '9',
      damage: '6',
      notes: '投げられる',
    },
    {
      name: '試しの杖',
      equipped: false,
      grip: '両手',
      category: '魔法',
      range: '6マス',
      target: '1体',
      resist: '消滅',
      accuracy: '6',
      damage: '5',
      notes: '',
    },
    {
      name: '試しの盾',
      equipped: false,
      grip: '片手',
      category: '盾',
      range: '',
      target: '',
      resist: '',
      accuracy: '',
      damage: '',
      notes: '',
    },
    {
      name: '合成：試しの牙',
      equipped: false,
      grip: '',
      category: '',
      range: '',
      target: '',
      resist: '',
      accuracy: '8',
      damage: '5',
      notes: 'その[武器]の[物D]を+2する',
    },
    {
      name: '',
      equipped: false,
      grip: '片手',
      category: '',
      range: '',
      target: '',
      resist: '',
      accuracy: '8',
      damage: '5',
      notes: '',
    },
  ],
  talents: [
    {
      name: '試しの一撃',
      timing: '攻撃',
      range: '武器',
      target: '武器',
      cost: '偶',
      limit: '1/T',
      effect: '命中判定の達成値に+2する。',
      source: 'メイン',
    },
    {
      name: '試しの守り',
      timing: '常時',
      range: '使用者',
      target: '使用者',
      cost: 'なし',
      limit: '',
      effect: '[装甲]に+1する。',
      source: 'サブ',
    },
    { name: '', timing: '', range: '', target: '', cost: '', limit: '', effect: '（効果の続き）', source: '' },
  ],
  items: [
    { name: 'アムリタ', count: '2', notes: '生命力を回復する。' },
    { name: '', count: '1', notes: '' },
  ],
  connections: [
    { name: '試しの師匠', relation: '師弟' },
    { name: '', relation: '' },
  ],
  profile: {
    level: '3',
    species: '人間',
    speciesType: '戦士',
    mainTitle: 'アークスレイヤー',
    mainTitleType: 'A',
    subTitle: 'ダークハンター',
    subTitleType: 'B',
    surfaceJob: '一般学生',
    organization: '退魔師協会',
    sex: '',
    age: '17',
    lifePath: { origin: '生来から得た', markPosition: '右手の甲', markShape: '太陽', purpose: '世界を救うため' },
    money: '200',
    memo: '試しのメモ\r\n2 行目',
    sheetUrl: 'https://charasheet.vampire-blood.net/1234567',
  },
};

/** 1 つの値の項目。シートの言葉と、保管所のデータの項目の名前と、読んだキャラクターの値の名前 */
const SINGLE_VALUE_ITEMS: readonly (readonly [string, string, string])[] = [
  ['戦闘能力値の生命', 'NP9', 'life'],
  ['合計値の行動', 'act', 'initiative'],
  ['合計値の移動力', 'ido', 'movement'],
  ['合計値の全力移動', 'zenryoku_ido', 'fullMovement'],
  ['合計値の装甲', 'def', 'armor'],
  ['合計値の結界', 'mdef', 'barrier'],
  ['体力の能力基本値', 'NK1', 'abilities.body.base'],
  ['敏捷の能力基本値', 'NK2', 'abilities.agility.base'],
  ['知性の能力基本値', 'NK3', 'abilities.intellect.base'],
  ['精神の能力基本値', 'NK4', 'abilities.spirit.base'],
  ['幸運の能力基本値', 'NK5', 'abilities.luck.base'],
  ['体力の判定値', 'NB1', 'abilities.body.check'],
  ['敏捷の判定値', 'NB2', 'abilities.agility.check'],
  ['知性の判定値', 'NB3', 'abilities.intellect.check'],
  ['精神の判定値', 'NB4', 'abilities.spirit.check'],
  ['幸運の判定値', 'NB5', 'abilities.luck.check'],
  ['戦闘能力値の命中', 'NP1', 'battle.accuracy'],
  ['合計値の回避', 'kaihi', 'battle.evasion'],
  ['戦闘能力値の発動', 'NP3', 'battle.activation'],
  ['戦闘能力値の抵抗', 'NP4', 'battle.resistance'],
  ['戦闘能力値の看破', 'NP5', 'battle.insight'],
  ['戦闘能力値の物D', 'NP6', 'battle.physicalDamage'],
  ['戦闘能力値の魔D', 'NP7', 'battle.magicalDamage'],
  ['合計/両手攻撃時の命中/発動', 'arms_total_hit', 'dualAttack.accuracy'],
  ['合計/両手攻撃時のダメージ', 'arms_total_damage', 'dualAttack.damage'],
  ['現在Lv.', 'Level', 'profile.level'],
  ['種族', 'manual_shuzoku', 'profile.species'],
  ['メイン称号', 'main_class', 'profile.mainTitle'],
  ['サブ称号', 'support_class', 'profile.subTitle'],
  ['表の職業', 'omote_face', 'profile.surfaceJob'],
  ['組織', 'shuzoku', 'profile.organization'],
  ['性別', 'sex', 'profile.sex'],
  ['年齢', 'age', 'profile.age'],
  ['経緯の名称', 'shutuji_name', 'profile.lifePath.origin'],
  ['霊紋の位置の名称', 'kyougu_name', 'profile.lifePath.markPosition'],
  ['霊紋の形の名称', 'shape_name', 'profile.lifePath.markShape'],
  ['目的の名称', 'unmei_name', 'profile.lifePath.purpose'],
  ['現在の所持金', 'money', 'profile.money'],
  ['その他メモ', 'pc_making_memo', 'profile.memo'],
];

/**
 * 1 つの値の項目ごとに、その項目だけに書かれたまま読むかを見る値を書いた組。
 * 名前と、土台のシートを読んだ時と違う、読んだキャラクターの値の名前と値の組と、項目の名前と値
 */
const SINGLE_VALUE_CASES = SINGLE_VALUE_ITEMS.map(([word, key, field]) => ({
  name: `${key} の「${word}」を ${field} に`,
  expected: { [field]: RAW_VALUE },
  params: [{ [key]: RAW_VALUE }] as const,
}));

/** 読んだキャラクターの、隠れた欄の番号から言葉にするプロフィールの値の名前 */
const PROFILE_CHOICE_FIELDS: readonly string[] = [
  'profile.speciesType',
  'profile.mainTitleType',
  'profile.subTitleType',
];

/** 保管所のデータの表の項目の名前の頭 */
type TablePrefix = 'arms' | 'skill' | 'item' | 'cone';

/** 表の項目の名前の頭ごとの、表の列の項目の名前 */
const TABLE_COLUMNS_OF: Readonly<Record<TablePrefix, readonly string[]>> = {
  arms: ARMS_TABLE_COLUMNS,
  skill: SKILL_TABLE_COLUMNS,
  item: ITEM_TABLE_COLUMNS,
  cone: CONNECTION_TABLE_COLUMNS,
};

/** 表の項目の名前の頭ごとの、読んだキャラクターの表 */
const TABLE_OF: Readonly<Record<TablePrefix, (character: KamigakariCharacter) => readonly object[]>> = {
  arms: (character) => character.weapons,
  skill: (character) => character.talents,
  item: (character) => character.items,
  cone: (character) => character.connections,
};

/** 表ごとの、列を番号として読む行の値の名前と、その列が空の文字の行を読んだ値 */
const BLANK_CHOICE_VALUES_OF: Readonly<Record<TablePrefix, Readonly<Record<string, unknown>>>> = {
  arms: { equipped: false, grip: '', category: '' },
  skill: {},
  item: {},
  cone: {},
};

/** 表の行の項目。表の項目の名前の頭と、列の項目の名前と、読んだ行の値の名前 */
type RowItem = readonly [TablePrefix, string, string];

/** 表の行の、列を書かれたまま読む項目 */
const ROW_ITEMS: readonly RowItem[] = [
  ['arms', 'arms_name', 'name'],
  ['arms', 'arms_range', 'range'],
  ['arms', 'arms_target', 'target'],
  ['arms', 'arms_resist', 'resist'],
  ['arms', 'arms_hit', 'accuracy'],
  ['arms', 'arms_damage', 'damage'],
  ['arms', 'arms_memo', 'notes'],
  ['skill', 'skill_name', 'name'],
  ['skill', 'skill_timing', 'timing'],
  ['skill', 'skill_range', 'range'],
  ['skill', 'skill_taisho', 'target'],
  ['skill', 'skill_cost', 'cost'],
  ['skill', 'skill_limit', 'limit'],
  ['skill', 'skill_memo', 'effect'],
  ['skill', 'skill_shozoku', 'source'],
  ['item', 'item_name', 'name'],
  ['item', 'item_num', 'count'],
  ['item', 'item_memo', 'notes'],
  ['cone', 'cone_name', 'name'],
  ['cone', 'cone_kankei', 'relation'],
];

/** 選択の欄の組。読んだ言葉と、隠れた欄の番号 */
type ChoiceCase = { expected: string; params: readonly [id: string] };

/** 武器の装備の組。チェックがあるかと、装備の番号 */
type EquippedCase = { expected: boolean; params: readonly [isEquip: string] };

/** 保管所の武器の用法の選択肢の表の、全部の番号と言葉 */
const GRIP_CASES: readonly ChoiceCase[] = [
  { expected: '片手', params: ['0'] },
  { expected: '両手', params: ['1'] },
];

/** 保管所の武器のカテゴリの選択肢の表の、全部の番号と言葉。番号 0 は空の選択肢 */
const CATEGORY_CASES: readonly ChoiceCase[] = [
  { expected: '', params: ['0'] },
  { expected: '肉弾/剣', params: ['1'] },
  { expected: '肉弾/槍', params: ['2'] },
  { expected: '肉弾/斧', params: ['3'] },
  { expected: '肉弾/槌', params: ['4'] },
  { expected: '射撃', params: ['5'] },
  { expected: '射撃/※', params: ['6'] },
  { expected: '魔法', params: ['7'] },
  { expected: '盾', params: ['8'] },
];

/** 保管所の種族の型の選択肢の表の、全部の番号と言葉。番号 0 は空の選択肢 */
const SPECIES_TYPE_CASES: readonly ChoiceCase[] = [
  { expected: '', params: ['0'] },
  { expected: '戦士', params: ['1'] },
  { expected: '汎用', params: ['2'] },
  { expected: '魔法', params: ['3'] },
];

/** 保管所のメイン称号のタイプの選択肢の表の、全部の番号と言葉 */
const MAIN_TITLE_TYPE_CASES: readonly ChoiceCase[] = [
  { expected: 'A', params: ['0'] },
  { expected: 'B', params: ['1'] },
];

/** 保管所のサブ称号のタイプの選択肢の表の、全部の番号と言葉。番号の振り方がメイン称号と違う */
const SUB_TITLE_TYPE_CASES: readonly ChoiceCase[] = [
  { expected: 'A', params: ['1'] },
  { expected: 'B', params: ['2'] },
];

/** 読んだキャラクターの、隠れた欄の番号から言葉にするプロフィールの値 */
type ProfileChoices = { speciesType: string; mainTitleType: string; subTitleType: string };

/**
 * 架空のシートの土台に変える道具をかけて、保管所の神我狩の読み手で神我狩のキャラクターに読む。
 *
 * @param changes 変える道具（かける順）
 * @returns 神我狩のキャラクター
 */
const read = (...changes: SheetChange[]): KamigakariCharacter =>
  charasheetKamigakariCharacterOf(kamigakariCharasheet(...changes));

/**
 * 武器と盾の表を、渡した 1 行だけにする道具を作る。書かない列は、架空のシートの最初の行の値にする。
 *
 * @param values 列の項目の名前と値
 * @returns 架空のシートを変える道具
 */
const withOneWeapon = (values: Partial<Record<(typeof ARMS_TABLE_COLUMNS)[number], string>>): SheetChange =>
  withTable(ARMS_TABLE_COLUMNS, [ARMS_TABLE_COLUMNS.map((column, index) => values[column] ?? BASE_ARMS[0][index])]);

/**
 * キャラクターか表の行の、配列でない値を、点で区切った値の名前と値の組にする。入れ子のオブジェクトはたどり、配列は読まない。
 *
 * @param value キャラクターか表の行
 * @param prefix 値の名前の頭に付ける道筋
 * @returns 値の名前と値の組
 */
function leafValuesOf(value: object, prefix = ''): Record<string, unknown> {
  const leaves: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    const name = `${prefix}${key}`;
    if (Array.isArray(child)) continue;
    if (child !== null && typeof child === 'object') {
      Object.assign(leaves, leafValuesOf(child, `${name}.`));
    } else {
      leaves[name] = child;
    }
  }
  return leaves;
}

/**
 * 架空のシートに変える道具をかけて読み、土台のシートを読んだ時と違う、キャラクターの配列でない値を、値の名前と値の組にする。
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
 * 架空のシートのシートの番号だけを変えて読み、プロフィールのシートのアドレスを返す。
 *
 * @param dataId シートの番号（`data_id`）
 * @returns 読んだシートのアドレス
 */
const sheetUrlOf = (dataId: number): string => read(withValues({ data_id: dataId })).profile.sheetUrl;

/**
 * 表の全部の列が空の文字の 1 行を読んだ行の値を作る。
 *
 * @param table 表の項目の名前の頭
 * @returns 列を書かれたまま読む値を空の文字にし、列を番号として読む値を空の列を読んだ値にした、行の値の名前と値の組
 */
const blankRowOf = (table: TablePrefix): Record<string, unknown> => ({
  ...BLANK_CHOICE_VALUES_OF[table],
  ...Object.fromEntries(ROW_ITEMS.filter(([prefix]) => prefix === table).map(([, , field]) => [field, ''])),
});

/**
 * 架空のシートの表を、1 つの列だけに値を書いて、ほかの列を空の文字にした 1 行にして読み、その表の読んだ行を返す。
 *
 * @param table 表の項目の名前の頭
 * @param column 値を書く列の項目の名前
 * @param value 書く値
 * @returns 読んだ表の行（表の順）
 */
const rowsReadWith = (table: TablePrefix, column: string, value: string): readonly object[] => {
  const columns = TABLE_COLUMNS_OF[table];
  return TABLE_OF[table](read(withTable(columns, [columns.map((name) => (name === column ? value : ''))])));
};

/** 表の行の項目ごとに、その列だけに書かれたまま読むかを見る値を書いた 1 行の表の組 */
const ROW_CASES = ROW_ITEMS.map(([table, column, field]) => ({
  name: `${column} を ${field} に`,
  expected: [{ ...blankRowOf(table), [field]: RAW_VALUE }],
  params: [table, column, RAW_VALUE] as const,
}));

/**
 * 選択の欄の組の、重ならない番号の数を数える。
 *
 * @param cases 選択の欄の組
 * @returns 重ならない番号の数
 */
const distinctIdCountOf = (cases: readonly ChoiceCase[]): number => new Set(cases.flatMap(({ params }) => params)).size;

/**
 * 架空のシートの武器と盾の表を、装備の番号だけを変えた 1 行にして読み、その行の装備のチェックがあるかを返す。
 *
 * @param isEquip 装備の番号（`arms_is_equip`）
 * @returns 読んだ武器の装備のチェックがあるか
 */
const equippedOf = (isEquip: string): boolean => read(withOneWeapon({ arms_is_equip: isEquip })).weapons[0].equipped;

/**
 * 架空のシートの武器と盾の表を、用法の番号だけを変えた 1 行にして読み、その行の用法を返す。
 *
 * @param yoho 用法の番号（`arms_yoho`）
 * @returns 読んだ武器の用法の言葉
 */
const gripOf = (yoho: string): string => read(withOneWeapon({ arms_yoho: yoho })).weapons[0].grip;

/**
 * 架空のシートの武器と盾の表を、カテゴリの番号だけを変えた 1 行にして読み、その行のカテゴリを返す。
 *
 * @param cate カテゴリの番号（`arms_cate`）
 * @returns 読んだ武器のカテゴリの言葉
 */
const categoryOf = (cate: string): string => read(withOneWeapon({ arms_cate: cate })).weapons[0].category;

/**
 * 架空のシートの種族の型の隠れた欄の番号だけを変えて読み、種族の型を返す。選択の欄（`SL_shuzoku_type`）は土台のまま。
 *
 * @param id 種族の型の番号（`shuzoku_type_id`）
 * @returns 読んだ種族の型の言葉
 */
const speciesTypeOf = (id: string): string => read(withValues({ shuzoku_type_id: id })).profile.speciesType;

/**
 * 架空のシートのメイン称号のタイプの隠れた欄の番号だけを変えて読み、メイン称号のタイプを返す。選択の欄（`SL_main_class_type`）は土台のまま。
 *
 * @param id メイン称号のタイプの番号（`main_class_type_id`）
 * @returns 読んだメイン称号のタイプの言葉
 */
const mainTitleTypeOf = (id: string): string => read(withValues({ main_class_type_id: id })).profile.mainTitleType;

/**
 * 架空のシートのサブ称号のタイプの隠れた欄の番号だけを変えて読み、サブ称号のタイプを返す。選択の欄（`SL_sub_class_type`）は土台のまま。
 *
 * @param id サブ称号のタイプの番号（`sub_class_type_id`）
 * @returns 読んだサブ称号のタイプの言葉
 */
const subTitleTypeOf = (id: string): string => read(withValues({ sub_class_type_id: id })).profile.subTitleType;

/**
 * 架空のシートの項目の値を置き換えて読み、種族の型とメイン称号とサブ称号のタイプを返す。
 *
 * @param values 置き換える項目の名前と値
 * @returns 読んだ種族の型とメイン称号とサブ称号のタイプの言葉
 */
const profileChoicesOf = (values: SheetData): ProfileChoices => {
  const { speciesType, mainTitleType, subTitleType } = read(withValues(values)).profile;
  return { speciesType, mainTitleType, subTitleType };
};

describe('基本の項目（神我狩の仕様書「基本の項目」）', () => {
  it.each<{ expected: string; params: readonly [dataId: number] }>([
    { expected: 'https://charasheet.vampire-blood.net/7654321', params: [7654321] },
  ])('シートの番号 $params のシートの参照元は「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = sheetUrlOf(...params);
    expect(actual).toBe(expected);
  });
});

describe('キャラクターシートのゲームデータ（神我狩の仕様書「キャラクターシートのゲームデータ」）', () => {
  it('土台のシートの値を読み、表は名前の空の行も飛ばさずに全部の行を表の順に読む', () => {
    const actual = read();
    expect(actual).toEqual(BASE_CHARACTER);
  });

  it.each(SINGLE_VALUE_CASES)(
    '項目 $name、書かれたまま読み、ほかの値は変えない（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = changedLeafValuesOf(withValues(...params));
      expect(actual).toStrictEqual(expected);
    }
  );

  it('読んだキャラクターの表でない値は、当てた 1 つの値の項目の全部と、プロフィールの選択の欄の 3 つと、シートのアドレスだけ', () => {
    const actual = new Set(Object.keys(leafValuesOf(read())));
    expect(actual).toEqual(
      new Set([...SINGLE_VALUE_ITEMS.map(([, , field]) => field), ...PROFILE_CHOICE_FIELDS, 'profile.sheetUrl'])
    );
  });

  it.each(ROW_CASES)(
    '1 行の表の列 $name、書かれたまま読み、名前の空の行も読み、ほかの値は空の列を読んだ値にする（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = rowsReadWith(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('武器のセクション（神我狩の仕様書「武器のセクション」）', () => {
  it('武器の用法（2）とカテゴリ（9）の選択肢の表の全部の番号を、重ねずに当てる', () => {
    const actual = [distinctIdCountOf(GRIP_CASES), distinctIdCountOf(CATEGORY_CASES)];
    expect(actual).toEqual([2, 9]);
  });

  it.each<EquippedCase>([{ expected: true, params: ['1'] }])(
    '武器の装備の番号 $params のチェックは $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = equippedOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<EquippedCase>([
    // 「番号が 1」を破る（保管所がチェックなしに書く番号）
    { expected: false, params: ['0'] },
    // 「番号が 1」を破る（1 のほかの 0 より大きい数）
    { expected: false, params: ['2'] },
    // 空
    { expected: false, params: [''] },
    // 文字種（全角の数字）
    { expected: false, params: ['１'] },
    // 余分な要素（前の空白）
    { expected: false, params: [' 1'] },
  ])('定義の外の武器の装備の番号 $params のチェックは $expected（エラーケース）', ({ expected, params }) => {
    const actual = equippedOf(...params);
    expect(actual).toBe(expected);
  });

  it.each(GRIP_CASES)('武器の用法の番号 $params は「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = gripOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<ChoiceCase>([
    // 範囲（表の番号のすぐ外）
    { expected: '', params: ['2'] },
    // 空
    { expected: '', params: [''] },
    // 文字種（全角の数字）
    { expected: '', params: ['１'] },
    // 余分な要素（後ろの空白）
    { expected: '', params: ['1 '] },
    // 形式（番号でなく言葉）
    { expected: '', params: ['両手'] },
  ])('表にない武器の用法の番号 $params は「$expected」（エラーケース）', ({ expected, params }) => {
    const actual = gripOf(...params);
    expect(actual).toBe(expected);
  });

  it.each(CATEGORY_CASES)('武器のカテゴリの番号 $params は「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = categoryOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<ChoiceCase>([
    // 範囲（表の番号のすぐ外）
    { expected: '', params: ['9'] },
    // 空
    { expected: '', params: [''] },
    // 文字種（全角の数字）
    { expected: '', params: ['７'] },
    // 余分な要素（前の空白）
    { expected: '', params: [' 7'] },
    // 形式（番号でなく言葉）
    { expected: '', params: ['魔法'] },
  ])('表にない武器のカテゴリの番号 $params は「$expected」（エラーケース）', ({ expected, params }) => {
    const actual = categoryOf(...params);
    expect(actual).toBe(expected);
  });
});

describe('プロフィールのセクション（神我狩の仕様書「プロフィールのセクション」）', () => {
  it('種族の型（4）とメイン称号のタイプ（2）とサブ称号のタイプ（2）の選択肢の表の全部の番号を、重ねずに当てる', () => {
    const actual = [
      distinctIdCountOf(SPECIES_TYPE_CASES),
      distinctIdCountOf(MAIN_TITLE_TYPE_CASES),
      distinctIdCountOf(SUB_TITLE_TYPE_CASES),
    ];
    expect(actual).toEqual([4, 2, 2]);
  });

  it.each(SPECIES_TYPE_CASES)('種族の型の番号 $params は「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = speciesTypeOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<ChoiceCase>([
    // 範囲（表の番号のすぐ外）
    { expected: '', params: ['4'] },
    // 空
    { expected: '', params: [''] },
    // 文字種（全角の数字）
    { expected: '', params: ['３'] },
    // 余分な要素（後ろの空白）
    { expected: '', params: ['3 '] },
    // 形式（番号でなく言葉）
    { expected: '', params: ['魔法'] },
  ])('表にない種族の型の番号 $params は「$expected」（エラーケース）', ({ expected, params }) => {
    const actual = speciesTypeOf(...params);
    expect(actual).toBe(expected);
  });

  it.each(MAIN_TITLE_TYPE_CASES)(
    'メイン称号のタイプの番号 $params は「$expected」（代表的な値）',
    ({ expected, params }) => {
      const actual = mainTitleTypeOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<ChoiceCase>([
    // 範囲（表の番号のすぐ外）
    { expected: '', params: ['2'] },
    // 空
    { expected: '', params: [''] },
    // 文字種（全角の数字）
    { expected: '', params: ['１'] },
    // 余分な要素（前の空白）
    { expected: '', params: [' 0'] },
    // 形式（番号でなく言葉）
    { expected: '', params: ['A'] },
  ])('表にないメイン称号のタイプの番号 $params は「$expected」（エラーケース）', ({ expected, params }) => {
    const actual = mainTitleTypeOf(...params);
    expect(actual).toBe(expected);
  });

  it.each(SUB_TITLE_TYPE_CASES)(
    'サブ称号のタイプの番号 $params は「$expected」（代表的な値）',
    ({ expected, params }) => {
      const actual = subTitleTypeOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<ChoiceCase>([
    // 範囲（表の番号の下のすぐ外）
    { expected: '', params: ['0'] },
    // 範囲（表の番号の上のすぐ外）
    { expected: '', params: ['3'] },
    // 空
    { expected: '', params: [''] },
    // 文字種（全角の数字）
    { expected: '', params: ['２'] },
    // 余分な要素（後ろの空白）
    { expected: '', params: ['2 '] },
    // 形式（番号でなく言葉）
    { expected: '', params: ['B'] },
  ])('表にないサブ称号のタイプの番号 $params は「$expected」（エラーケース）', ({ expected, params }) => {
    const actual = subTitleTypeOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ name: string; expected: ProfileChoices; params: readonly [values: SheetData] }>([
    {
      name: '隠れた欄の番号が選択の欄（SL_ の項目）の番号と違い、メイン称号とサブ称号のタイプの番号がどちらも 1 のシート',
      expected: { speciesType: '魔法', mainTitleType: 'B', subTitleType: 'A' },
      params: [
        {
          shuzoku_type_id: '3',
          SL_shuzoku_type: '1',
          main_class_type_id: '1',
          SL_main_class_type: '0',
          sub_class_type_id: '1',
          SL_sub_class_type: '2',
        },
      ],
    },
  ])('$name は、隠れた欄の番号を欄ごとの選択肢の表で言葉にする（間違えやすいケース）', ({ expected, params }) => {
    const actual = profileChoicesOf(...params);
    expect(actual).toEqual(expected);
  });
});
