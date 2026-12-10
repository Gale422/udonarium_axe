// 保管所のアリアンロッド2E の読み手の単体テスト。
// 保管所の記録から、値を記録が返したまま読み、表の全部の行を読み、種族の選択の番号を種族の選択肢の表で名前にし、
// 命中の合計から合計の仕方を決め、スキルの 4 つの表を作成画面の順につなぐ処理を確かめる。
import type {
  Ar2eAbilityId,
  Ar2eAbilityScore,
  Ar2eBattle,
  Ar2eBelongings,
  Ar2eCharacter,
  Ar2eCheckId,
  Ar2eCheckScore,
  Ar2eConnection,
  Ar2eEquipmentRow,
  Ar2eEquipmentRowId,
  Ar2eGeis,
  Ar2eHandedness,
  Ar2eHands,
  Ar2eProfile,
  Ar2eResources,
  Ar2eSkill,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import {
  charasheetAr2eCharacterOf,
  charasheetWith,
  CONNECTION_TABLE_COLUMNS,
  ITEM_TABLE_COLUMNS,
  type SkillColumn,
  withSingleSkill,
  withSkillTable,
} from '@axe/testing/charasheet-ar2e/charasheet-ar2e-fixtures';
import { type SheetChange, withoutKeys, withTable, withValues } from '@axe/testing/sheet-import/sheet-changes';

/** 架空のシートを変えて読む組。名前と、読んだ値と、架空のシートを変える道具（かける順） */
type ReadCase<Expected> = { name: string; expected: Expected; params: SheetChange[] };

/** 値のない判定の振り方 */
const EMPTY_CHECK: Ar2eCheckScore = { dice: '', modifier: '' };

/** 土台のシートの判定。能力値の判定は値のない振り方 */
const BASE_CHECKS: Record<Ar2eCheckId, Ar2eCheckScore> = {
  str: EMPTY_CHECK,
  dex: EMPTY_CHECK,
  agi: EMPTY_CHECK,
  int: EMPTY_CHECK,
  sen: EMPTY_CHECK,
  mnd: EMPTY_CHECK,
  luk: EMPTY_CHECK,
  trapDetect: { dice: '2', modifier: '3' },
  trapRelease: { dice: '2', modifier: '3' },
  dangerDetect: { dice: '2', modifier: '3' },
  enemyLore: { dice: '2', modifier: '2' },
  appraisal: { dice: '2', modifier: '2' },
  magic: { dice: '2', modifier: '5' },
  song: { dice: '2', modifier: '3' },
  alchemy: { dice: '2', modifier: '3' },
};

/** 全部の判定を値のない振り方にした判定 */
const EMPTY_CHECKS: Record<Ar2eCheckId, Ar2eCheckScore> = {
  str: EMPTY_CHECK,
  dex: EMPTY_CHECK,
  agi: EMPTY_CHECK,
  int: EMPTY_CHECK,
  sen: EMPTY_CHECK,
  mnd: EMPTY_CHECK,
  luk: EMPTY_CHECK,
  trapDetect: EMPTY_CHECK,
  trapRelease: EMPTY_CHECK,
  dangerDetect: EMPTY_CHECK,
  enemyLore: EMPTY_CHECK,
  appraisal: EMPTY_CHECK,
  magic: EMPTY_CHECK,
  song: EMPTY_CHECK,
  alchemy: EMPTY_CHECK,
};

/** 特殊な判定のダイス数と合計の、キャラクター保管所の項目名 */
const SPECIAL_CHECK_KEYS = [
  'dice_wanatanti',
  'THG1',
  'dice_wanakaijo',
  'THG2',
  'dice_kanti',
  'THG3',
  'dice_sikibetu',
  'THG4',
  'dice_kantei',
  'THG5',
  'dice_majutu',
  'THG6',
  'dice_juka',
  'THG7',
  'dice_renkin',
  'THG8',
];

/** 土台のシートの戦闘の値 */
const BASE_BATTLE: Ar2eBattle = {
  accuracy: { dice: '2', total: '', right: '5', left: '3' },
  attack: { dice: '2', total: '', right: '9', left: '4' },
  evasion: { dice: '2', modifier: '4' },
  physicalDefense: '8',
  magicalDefense: '6',
  initiative: '7',
  movement: '9',
};

/** 戦闘の値の、キャラクター保管所の項目名 */
const BATTLE_KEYS = [
  'dice_meichu',
  'BSUM1T',
  'BSUM1R',
  'BSUM1L',
  'dice_attack',
  'BSUM2T',
  'BSUM2R',
  'BSUM2L',
  'dice_kaihi',
  'BSUM3',
  'BSUM4',
  'BSUM5',
  'BSUM6',
  'BSUM7',
];

/** 有限の数にならないほど大きい数の文字。1 の後ろに 0 を 400 個並べる */
const HUGE_NUMBER = `1${'0'.repeat(400)}`;

/** どの欄も空の文字の装備の表の行 */
const BLANK_EQUIPMENT_ROW: Ar2eEquipmentRow = { attack: '', physicalDefense: '', magicalDefense: '' };

/** 装備の表の行の識別子と、行の名前と、キャラクター保管所の項目名の頭 */
const EQUIPMENT_ROWS: readonly (readonly [Ar2eEquipmentRowId, string, string])[] = [
  ['right', '右手', 'BIR'],
  ['left', '左手', 'BIL'],
  ['head', '頭', 'BIH'],
  ['body', '胴', 'BIB'],
  ['support', '補助', 'BIS'],
  ['accessory', '装身具', 'BIA'],
  ['skill', 'スキル', 'BSK'],
  ['other', '他', 'BOT'],
];

/** 装備の表の列と、列の名前と、キャラクター保管所の項目名の頭の後ろの番号 */
const EQUIPMENT_COLUMNS: readonly (readonly [keyof Ar2eEquipmentRow, string, number])[] = [
  ['attack', '攻撃力', 2],
  ['physicalDefense', '物理防御', 4],
  ['magicalDefense', '魔法防御', 5],
];

/** 装備の表の欄を読む組。名前と、読んだ欄の値と、欄の行と列と、架空のシートを変える道具 */
type EquipmentCellCase = {
  name: string;
  expected: string;
  params: readonly [row: Ar2eEquipmentRowId, column: keyof Ar2eEquipmentRow, change: SheetChange];
};

/** 装備の表の全部の欄に、その欄だけに「CL+8」を書いた組 */
const EQUIPMENT_CELL_CASES: readonly EquipmentCellCase[] = EQUIPMENT_ROWS.flatMap(([row, rowName, prefix]) =>
  EQUIPMENT_COLUMNS.map(([column, columnName, number]): EquipmentCellCase => ({
    name: `${rowName}の行の${columnName}の欄（${prefix}${number}）`,
    expected: 'CL+8',
    params: [row, column, withValues({ [`${prefix}${number}`]: 'CL+8' })],
  }))
);

/** どの値も空の文字のスキル */
const BLANK_SKILL: Ar2eSkill = {
  name: '',
  source: '',
  category: '',
  level: '',
  timing: '',
  check: '',
  target: '',
  range: '',
  cost: '',
  requirement: '',
  effect: '',
};

/** スキルの表の列と、読んだスキルの値の名前 */
const SKILL_COLUMN_FIELDS: readonly (readonly [SkillColumn, keyof Ar2eSkill])[] = [
  ['name', 'name'],
  ['shozoku', 'source'],
  ['lv', 'level'],
  ['timing', 'timing'],
  ['hantei', 'check'],
  ['taisho', 'target'],
  ['range', 'range'],
  ['cost', 'cost'],
  ['page', 'requirement'],
  ['memo', 'effect'],
];

/** スキルの表の列ごとに、その列だけに「04」を書いた 1 行の表の組 */
const SKILL_COLUMN_CASES: readonly ReadCase<readonly Ar2eSkill[]>[] = SKILL_COLUMN_FIELDS.map(([column, field]) => ({
  name: `スキルの表の列 ${column} だけに「04」を書いた 1 行の表`,
  // 種族スキルと最初のメインクラスのスキルは、1 行だけの表なので、土台のシートの空の行を先に読む
  expected: [BLANK_SKILL, BLANK_SKILL, { ...BLANK_SKILL, [field]: '04' }],
  params: [withSkillTable('skill', { name: '', [column]: '04' })],
}));

/** 土台のシートのプロフィール */
const BASE_PROFILE: Ar2eProfile = {
  player: '',
  level: '5',
  race: 'ヒューリン',
  gender: '女',
  age: '20',
  mainClass: 'ウォーリア',
  supportClass: 'アコライト',
  titleClass: '',
  guild: '',
  note: '容姿\r\n経歴',
};

/** 種族の選択の番号を渡す組。種族と、種族の選択の番号 */
type RaceCase = { expected: string; params: [string] };

/** 種族の選択肢の表の、名前のある全部の番号の組 */
const RACE_TABLE_CASES: readonly RaceCase[] = [
  { expected: 'ヒューリン', params: ['1'] },
  { expected: 'エルダナーン', params: ['2'] },
  { expected: 'ネヴァーフ', params: ['3'] },
  { expected: 'フィルボル', params: ['4'] },
  { expected: 'ヴァーナ', params: ['5'] },
  { expected: 'ドゥアン', params: ['6'] },
  { expected: 'エクスマキナ', params: ['7'] },
  { expected: 'ドラゴネット', params: ['8'] },
  { expected: 'アーシアン', params: ['9'] },
];

/**
 * 架空のシートを変え、アリアンロッド2E のキャラクターに読む。
 *
 * @param changes 架空のシートを変える道具（かける順）
 * @returns アリアンロッド2E のキャラクター
 */
const read = (...changes: SheetChange[]): Ar2eCharacter => charasheetAr2eCharacterOf(charasheetWith(...changes));

/**
 * 命中の合計を置き換えた架空のシートを読み、合計の仕方を返す。
 *
 * @param total 命中の合計（`BSUM1T`）の値
 * @returns 合計の仕方
 */
const handednessOf = (total: string): Ar2eHandedness => read(withValues({ BSUM1T: total })).handedness;

/**
 * 種族の選択の番号を置き換えた架空のシートを読み、プロフィールの種族を返す。
 *
 * @param number 種族の選択の番号（`SL_shuzoku`）の値
 * @returns プロフィールの種族
 */
const raceOf = (number: string): string => read(withValues({ SL_shuzoku: number })).profile.race;

describe('リソースのセクション（アリアンロッド2E の仕様書「リソースのセクション」）', () => {
  it.each<ReadCase<Ar2eResources>>([
    { name: '土台のシート', expected: { hp: '60', mp: '40', fate: '4', fateLimit: '' }, params: [] },
  ])('$name の HP と MP とフェイトとフェイト使用上限は $expected（代表的な値）', ({ expected, params }) => {
    const actual = read(...params).resources;
    expect(actual).toEqual(expected);
  });

  it.each<ReadCase<Ar2eResources>>([
    {
      name: 'HP と MP とフェイトの項目のないシート',
      expected: { hp: '', mp: '', fate: '', fateLimit: '' },
      params: [withoutKeys('NP8', 'NP9', 'V_fate')],
    },
  ])('$name の HP と MP とフェイトとフェイト使用上限は $expected（境界値）', ({ expected, params }) => {
    const actual = read(...params).resources;
    expect(actual).toEqual(expected);
  });

  it.each<ReadCase<Ar2eResources>>([
    {
      name: 'HP が「05」で、MP が前後に空白のある「 6 」で、フェイトが全角の「４」のシート',
      expected: { hp: '05', mp: ' 6 ', fate: '４', fateLimit: '' },
      params: [withValues({ NP8: '05', NP9: ' 6 ', V_fate: '４' })],
    },
  ])(
    '$name の HP と MP とフェイトは書かれたままで、フェイト使用上限は空の文字の $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = read(...params).resources;
      expect(actual).toEqual(expected);
    }
  );
});

describe('能力値のセクション（アリアンロッド2E の仕様書「能力値のセクション」）', () => {
  it.each<ReadCase<Record<Ar2eAbilityId, Ar2eAbilityScore>>>([
    {
      name: '7 つの能力値の基本値と能力値に、全部違う値を書いたシート',
      expected: {
        str: { base: '21', bonus: '01' },
        dex: { base: '22', bonus: '02' },
        agi: { base: '23', bonus: '03' },
        int: { base: '24', bonus: '04' },
        sen: { base: '25', bonus: '05' },
        mnd: { base: '26', bonus: '06' },
        luk: { base: '27', bonus: '07' },
      },
      params: [
        withValues({
          NK1: '21',
          NP1: '01',
          NK2: '22',
          NP2: '02',
          NK3: '23',
          NP3: '03',
          NK4: '24',
          NP4: '04',
          NK5: '25',
          NP5: '05',
          NK6: '26',
          NP6: '06',
          NK7: '27',
          NP7: '07',
        }),
      ],
    },
  ])('$name の能力値ごとの基本値と能力値は、NK と NP の同じ番号の項目の値（代表的な値）', ({ expected, params }) => {
    const actual = read(...params).abilities;
    expect(actual).toEqual(expected);
  });

  it.each<ReadCase<Record<Ar2eAbilityId, Ar2eAbilityScore>>>([
    {
      name: '筋力の基本値と能力値の項目のないシート',
      expected: {
        str: { base: '', bonus: '' },
        dex: { base: '10', bonus: '3' },
        agi: { base: '9', bonus: '3' },
        int: { base: '8', bonus: '2' },
        sen: { base: '9', bonus: '3' },
        mnd: { base: '11', bonus: '3' },
        luk: { base: '7', bonus: '2' },
      },
      params: [withoutKeys('NK1', 'NP1')],
    },
  ])('$name の能力値ごとの基本値と能力値は、項目のない値を空の文字にする（境界値）', ({ expected, params }) => {
    const actual = read(...params).abilities;
    expect(actual).toEqual(expected);
  });
});

describe('判定のセクション（アリアンロッド2E の仕様書「判定のセクション」）', () => {
  it.each<ReadCase<Record<Ar2eCheckId, Ar2eCheckScore>>>([
    { name: '土台のシート', expected: BASE_CHECKS, params: [] },
    {
      name: '特殊な判定のダイス数と合計の項目に、全部違う値を書いたシート',
      expected: {
        ...BASE_CHECKS,
        trapDetect: { dice: '1', modifier: '11' },
        trapRelease: { dice: '2', modifier: '12' },
        dangerDetect: { dice: '3', modifier: '13' },
        enemyLore: { dice: '4', modifier: '14' },
        appraisal: { dice: '5', modifier: '15' },
        magic: { dice: '6', modifier: '16' },
        song: { dice: '7', modifier: '17' },
        alchemy: { dice: '8', modifier: '18' },
      },
      params: [
        withValues({
          dice_wanatanti: '1',
          THG1: '11',
          dice_wanakaijo: '2',
          THG2: '12',
          dice_kanti: '3',
          THG3: '13',
          dice_sikibetu: '4',
          THG4: '14',
          dice_kantei: '5',
          THG5: '15',
          dice_majutu: '6',
          THG6: '16',
          dice_juka: '7',
          THG7: '17',
          dice_renkin: '8',
          THG8: '18',
        }),
      ],
    },
  ])(
    '$name の判定は、能力値の判定を値のない振り方にし、特殊な判定をダイス数と合計の項目の値にする（代表的な値）',
    ({ expected, params }) => {
      const actual = read(...params).checks;
      expect(actual).toEqual(expected);
    }
  );

  it.each<ReadCase<Record<Ar2eCheckId, Ar2eCheckScore>>>([
    {
      name: '特殊な判定のダイス数と合計の項目のないシート',
      expected: EMPTY_CHECKS,
      params: [withoutKeys(...SPECIAL_CHECK_KEYS)],
    },
  ])('$name の判定は、どの判定も値のない振り方にする（境界値）', ({ expected, params }) => {
    const actual = read(...params).checks;
    expect(actual).toEqual(expected);
  });

  it.each<ReadCase<Record<Ar2eCheckId, Ar2eCheckScore>>>([
    {
      name: '魔術判定の合計の項目だけがないシート',
      expected: { ...BASE_CHECKS, magic: { dice: '2', modifier: '' } },
      params: [withoutKeys('THG6')],
    },
    {
      name: 'トラップ探知のダイス数が「03」で、合計が「+3 」のシート',
      expected: { ...BASE_CHECKS, trapDetect: { dice: '03', modifier: '+3 ' } },
      params: [withValues({ dice_wanatanti: '03', THG1: '+3 ' })],
    },
  ])('$name の判定は、ほかの値で補わずに書かれたままの値にする（間違えやすいケース）', ({ expected, params }) => {
    const actual = read(...params).checks;
    expect(actual).toEqual(expected);
  });
});

describe('戦闘のセクション（アリアンロッド2E の仕様書「戦闘のセクション」）', () => {
  it.each<ReadCase<Ar2eBattle>>([
    { name: '土台のシート', expected: BASE_BATTLE, params: [] },
    {
      name: '戦闘の値の項目に、全部違う値を書いたシート',
      expected: {
        accuracy: { dice: '1', total: '2', right: '3', left: '4' },
        attack: { dice: '5', total: '6', right: '7', left: '8' },
        evasion: { dice: '9', modifier: '10' },
        physicalDefense: '11',
        magicalDefense: '12',
        initiative: '13',
        movement: '14',
      },
      params: [
        withValues({
          dice_meichu: '1',
          BSUM1T: '2',
          BSUM1R: '3',
          BSUM1L: '4',
          dice_attack: '5',
          BSUM2T: '6',
          BSUM2R: '7',
          BSUM2L: '8',
          dice_kaihi: '9',
          BSUM3: '10',
          BSUM4: '11',
          BSUM5: '12',
          BSUM6: '13',
          BSUM7: '14',
        }),
      ],
    },
  ])('$name の戦闘の値は、項目の値を書かれたまま置いた値（代表的な値）', ({ expected, params }) => {
    const actual = read(...params).battle;
    expect(actual).toEqual(expected);
  });

  it.each<ReadCase<Ar2eBattle>>([
    {
      name: '戦闘の値の項目のないシート',
      expected: {
        accuracy: { dice: '', total: '', right: '', left: '' },
        attack: { dice: '', total: '', right: '', left: '' },
        evasion: { dice: '', modifier: '' },
        physicalDefense: '',
        magicalDefense: '',
        initiative: '',
        movement: '',
      },
      params: [withoutKeys(...BATTLE_KEYS)],
    },
  ])('$name の戦闘の値は、どれも空の文字（境界値）', ({ expected, params }) => {
    const actual = read(...params).battle;
    expect(actual).toEqual(expected);
  });

  it.each<ReadCase<Ar2eBattle>>([
    {
      name: '回避が「+3」で、移動力が 1 の後ろに 0 を 400 個並べた値のシート',
      expected: { ...BASE_BATTLE, evasion: { dice: '2', modifier: '+3' }, movement: HUGE_NUMBER },
      params: [withValues({ BSUM3: '+3', BSUM7: HUGE_NUMBER })],
    },
  ])('$name の戦闘の値は、数に直さずに書かれたまま置いた値（間違えやすいケース）', ({ expected, params }) => {
    const actual = read(...params).battle;
    expect(actual).toEqual(expected);
  });
});

describe('キャラクター保管所の「CL」を含む装備の値（アリアンロッド2E の仕様書「キャラクター保管所の「CL」を含む装備の値」）', () => {
  it('装備の表の全部の欄（8 行と 3 列の 24）を重ねずに当てる', () => {
    expect(new Set(EQUIPMENT_CELL_CASES.map(({ params: [row, column] }) => `${row}.${column}`)).size).toBe(24);
  });

  it.each<ReadCase<Record<Ar2eEquipmentRowId, Ar2eEquipmentRow>>>([
    {
      name: '土台のシート',
      expected: {
        right: { ...BLANK_EQUIPMENT_ROW, attack: '7' },
        left: { ...BLANK_EQUIPMENT_ROW, attack: '2' },
        head: BLANK_EQUIPMENT_ROW,
        body: BLANK_EQUIPMENT_ROW,
        support: BLANK_EQUIPMENT_ROW,
        accessory: BLANK_EQUIPMENT_ROW,
        skill: BLANK_EQUIPMENT_ROW,
        other: BLANK_EQUIPMENT_ROW,
      },
      params: [],
    },
  ])('$name の装備の表は、右手と左手の攻撃力の欄のほかを空の文字にした値（代表的な値）', ({ expected, params }) => {
    const actual = read(...params).equipment;
    expect(actual).toEqual(expected);
  });

  it.each(EQUIPMENT_CELL_CASES)(
    '$name だけに書いたシートの、その欄の値は「$expected」（代表的な値）',
    ({ expected, params: [row, column, change] }) => {
      const actual = read(change).equipment[row][column];
      expect(actual).toBe(expected);
    }
  );

  it.each<EquipmentCellCase>([
    {
      name: '頭の行の攻撃力の欄が全角の「ＣＬ」',
      expected: 'ＣＬ',
      params: ['head', 'attack', withValues({ BIH2: 'ＣＬ' })],
    },
    {
      name: '右手の行の攻撃力の欄が「Cl+8」',
      expected: 'Cl+8',
      params: ['right', 'attack', withValues({ BIR2: 'Cl+8' })],
    },
  ])('$name のシートの、その欄の値は書かれたままの「$expected」（間違えやすいケース）', ({ expected, params }) => {
    const [row, column, change] = params;
    const actual = read(change).equipment[row][column];
    expect(actual).toBe(expected);
  });
});

describe('武器を持つ手（アリアンロッド2E の仕様書「武器を持つ手」）', () => {
  it.each<ReadCase<Ar2eHands>>([
    {
      name: '土台のシート',
      expected: {
        right: { name: '試しの剣', type: '片手剣', attack: '7' },
        left: { name: '試しの短剣', type: '短剣', attack: '2' },
      },
      params: [],
    },
  ])('$name の右手と左手は、名前と種別と攻撃力の欄の値（代表的な値）', ({ expected, params }) => {
    const actual = read(...params).hands;
    expect(actual).toEqual(expected);
  });

  it.each<ReadCase<Ar2eHands>>([
    {
      name: '右手の名前が空の文字で、左手の項目のないシート',
      expected: {
        right: { name: '', type: '片手剣', attack: '7' },
        left: { name: '', type: '', attack: '' },
      },
      params: [withValues({ IR_name: '' }), withoutKeys('IL_name', 'IL_type', 'BIL2')],
    },
  ])('$name の右手と左手は、名前の空の手もそのまま置いた値（境界値）', ({ expected, params }) => {
    const actual = read(...params).hands;
    expect(actual).toEqual(expected);
  });

  it.each<ReadCase<Ar2eHands>>([
    {
      name: '右手の名前が「-」で、左手の種別が「-」のシート',
      expected: {
        right: { name: '-', type: '片手剣', attack: '7' },
        left: { name: '試しの短剣', type: '-', attack: '2' },
      },
      params: [withValues({ IR_name: '-', IL_type: '-' })],
    },
    {
      name: '左手に攻撃力の欄が空の盾を持つシート',
      expected: {
        right: { name: '試しの剣', type: '片手剣', attack: '7' },
        left: { name: '試しの盾', type: '盾', attack: '' },
      },
      params: [withValues({ IL_name: '試しの盾', IL_type: '盾', BIL2: '' })],
    },
  ])('$name の右手と左手は、書かれたままの値（間違えやすいケース）', ({ expected, params }) => {
    const actual = read(...params).hands;
    expect(actual).toEqual(expected);
  });
});

describe('合計の仕方（アリアンロッド2E の仕様書「合計の仕方」）', () => {
  it.each<{ expected: Ar2eHandedness; params: [string] }>([{ expected: '全部表示', params: ['7'] }])(
    '命中の合計が $params のシートの合計の仕方は $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = handednessOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<{ expected: Ar2eHandedness; params: [string] }>([
    { expected: '全部表示', params: ['0'] },
    { expected: '合計しない', params: [''] },
  ])('命中の合計が $params のシートの合計の仕方は $expected（境界値）', ({ expected, params }) => {
    const actual = handednessOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ expected: Ar2eHandedness; params: [string] }>([{ expected: '全部表示', params: [' -1 '] }])(
    '命中の合計が $params のシートの合計の仕方は $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = handednessOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<{ expected: Ar2eHandedness; params: [string] }>([
    // 「命中の合計が 10 進の数」を破る（数でない文字）
    { expected: '合計しない', params: ['なし'] },
  ])('定義の外の命中の合計 $params のシートの合計の仕方は $expected（エラーケース）', ({ expected, params }) => {
    const actual = handednessOf(...params);
    expect(actual).toBe(expected);
  });
});

describe('スキルのセクション（アリアンロッド2E の仕様書「スキルのセクション」）', () => {
  it('スキルの表の全部の列（10 列）を重ねずに当てる', () => {
    expect(new Set(SKILL_COLUMN_FIELDS.map(([column]) => column)).size).toBe(10);
  });

  it.each(SKILL_COLUMN_CASES)(
    '$name のシートのスキルは、その列の値を書かれたまま置き、分類を空の文字にした値（代表的な値）',
    ({ expected, params }) => {
      const actual = read(...params).skills;
      expect(actual).toEqual(expected);
    }
  );

  it.each<ReadCase<readonly Ar2eSkill[]>>([
    {
      name: 'スキルの表と一般スキルの表に行がなく、1 行だけの 2 つの表の項目もないシート',
      expected: [BLANK_SKILL, BLANK_SKILL],
      params: [withSkillTable('skill'), withoutKeys('shuzoku_skill_name', 'm_cls_skill_name', 'V_mcls_skill_lv')],
    },
  ])('$name のスキルは、1 行だけの 2 つの表の行を空の値で置いた値（境界値）', ({ expected, params }) => {
    const actual = read(...params).skills;
    expect(actual).toEqual(expected);
  });

  it.each<ReadCase<string[]>>([
    {
      name: '4 つの表に、名前の空の行も含めて行を書いたシート',
      expected: [
        '試しの種族スキル',
        '試しのクラススキル',
        '試しのスキル1',
        '',
        '試しのスキル2',
        '試しの一般スキル',
        '',
      ],
      params: [
        withSingleSkill('shuzoku_skill', { name: '試しの種族スキル' }),
        withSingleSkill('m_cls_skill', { name: '試しのクラススキル' }),
        withSkillTable('skill', { name: '試しのスキル1' }, { memo: '名前のない行' }, { name: '試しのスキル2' }),
        withSkillTable('ippanskill', { name: '試しの一般スキル' }, { memo: '名前のない行' }),
      ],
    },
  ])(
    '$name のスキルの名前は、種族スキルと最初のメインクラスのスキルとスキルの表と一般スキルの表の順に全部の行を並べた $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = read(...params).skills.map((skill) => skill.name);
      expect(actual).toEqual(expected);
    }
  );

  it.each<ReadCase<string[]>>([
    {
      name: '4 つの表の SL らしい項目に、全部違う値を書いたシート',
      expected: ['', '4', '2', '1'],
      params: [
        withSingleSkill('shuzoku_skill', { name: '試しの種族スキル' }),
        withValues({ shuzoku_skill_lv: '3' }),
        withSingleSkill('m_cls_skill', { name: '試しのクラススキル', lv: '4' }),
        withValues({ m_cls_skill_lv: '9' }),
        withSkillTable('skill', { name: '試しのスキル', lv: '2' }),
        withSkillTable('ippanskill', { name: '試しの一般スキル', lv: '1' }),
      ],
    },
  ])(
    '$name のスキルの SL は、種族スキルを空の文字、最初のメインクラスのスキルを V_mcls_skill_lv、ほかを行の lv にした $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = read(...params).skills.map((skill) => skill.level);
      expect(actual).toEqual(expected);
    }
  );
});

describe('携行品・所持品のセクション（アリアンロッド2E の仕様書「携行品・所持品のセクション」）', () => {
  it.each<ReadCase<Ar2eBelongings>>([
    {
      name: '土台のシート',
      expected: {
        money: '1000',
        content: '',
        items: [
          { name: '回復薬', weight: '1', price: '30', notes: 'HPを回復する' },
          { name: '', weight: '', price: '', notes: '' },
        ],
      },
      params: [],
    },
  ])('$name の携行品・所持品は、所持金と空の内容と所持品の表の全部の行（代表的な値）', ({ expected, params }) => {
    const actual = read(...params).belongings;
    expect(actual).toEqual(expected);
  });

  it.each<ReadCase<Ar2eBelongings>>([
    {
      name: '所持金と所持品の表の項目のないシート',
      expected: { money: '', content: '', items: [] },
      params: [withoutKeys('money', ...ITEM_TABLE_COLUMNS)],
    },
  ])('$name の携行品・所持品は、空の所持金と、空の書かれた内容と、空の並び（境界値）', ({ expected, params }) => {
    const actual = read(...params).belongings;
    expect(actual).toEqual(expected);
  });

  it.each<ReadCase<Ar2eBelongings>>([
    {
      name: '名称の空の行と、名称と重量に空白のある行の所持品の表のシート',
      expected: {
        money: '1000',
        content: '',
        items: [
          { name: '', weight: '1', price: '30', notes: '試しのメモ' },
          { name: '　試しのランタン', weight: ' 2 ', price: '', notes: '' },
        ],
      },
      params: [
        withTable(ITEM_TABLE_COLUMNS, [
          ['', '1', '30', '試しのメモ'],
          ['　試しのランタン', ' 2 ', '', ''],
        ]),
      ],
    },
  ])('$name の所持品は、名称の空の行も、書かれたまま置いた値（間違えやすいケース）', ({ expected, params }) => {
    const actual = read(...params).belongings;
    expect(actual).toEqual(expected);
  });
});

describe('誓約のセクション（アリアンロッド2E の仕様書「誓約のセクション」）', () => {
  it.each<ReadCase<readonly Ar2eGeis[]>>([{ name: '土台のシート', expected: [], params: [] }])(
    '$name の誓約は、キャラクター保管所に誓約の項目がないので $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = read(...params).geises;
      expect(actual).toEqual(expected);
    }
  );
});

describe('コネクションのセクション（アリアンロッド2E の仕様書「コネクションのセクション」）', () => {
  it.each<ReadCase<readonly Ar2eConnection[]>>([
    {
      name: 'コネクションの表に 2 行を書いたシート',
      expected: [
        { name: '試しの友', relation: '友人', note: '' },
        { name: '試しの師', relation: '', note: '' },
      ],
      params: [
        withTable(CONNECTION_TABLE_COLUMNS, [
          ['試しの友', '友人'],
          ['試しの師', ''],
        ]),
      ],
    },
  ])('$name のコネクションは、全部の行の名前と関係と、空の備考（代表的な値）', ({ expected, params }) => {
    const actual = read(...params).connections;
    expect(actual).toEqual(expected);
  });

  it.each<ReadCase<readonly Ar2eConnection[]>>([
    { name: 'コネクションの表の項目のないシート', expected: [], params: [withoutKeys(...CONNECTION_TABLE_COLUMNS)] },
  ])('$name のコネクションは $expected（境界値）', ({ expected, params }) => {
    const actual = read(...params).connections;
    expect(actual).toEqual(expected);
  });

  it.each<ReadCase<readonly Ar2eConnection[]>>([
    { name: '土台のシート', expected: [{ name: '', relation: '', note: '' }], params: [] },
    {
      name: '名前の空の行に関係を書いたシート',
      expected: [{ name: '', relation: '名前のない関係', note: '' }],
      params: [withTable(CONNECTION_TABLE_COLUMNS, [['', '名前のない関係']])],
    },
  ])('$name のコネクションは、名前の空の行も置いた $expected（間違えやすいケース）', ({ expected, params }) => {
    const actual = read(...params).connections;
    expect(actual).toEqual(expected);
  });
});

describe('プロフィールのセクション（アリアンロッド2E の仕様書「プロフィールのセクション」）', () => {
  it.each<ReadCase<Ar2eProfile>>([
    { name: '土台のシート', expected: BASE_PROFILE, params: [] },
    {
      name: 'CL と性別と年齢とメインクラスとサポートクラスとメモに、全部違う値を書いたシート',
      expected: {
        ...BASE_PROFILE,
        level: '05',
        gender: '試しの性別',
        age: '試しの年齢',
        mainClass: '試しのメインクラス',
        supportClass: '試しのサポートクラス',
        note: '試しのメモ',
      },
      params: [
        withValues({
          V_level: '05',
          sex: '試しの性別',
          age: '試しの年齢',
          main_class: '試しのメインクラス',
          support_class: '試しのサポートクラス',
          pc_making_memo: '試しのメモ',
        }),
      ],
    },
  ])('$name のプロフィールは、PL と称号クラスと所属ギルドを空の文字にした値（代表的な値）', ({ expected, params }) => {
    const actual = read(...params).profile;
    expect(actual).toEqual(expected);
  });

  it.each<ReadCase<Ar2eProfile>>([
    {
      name: 'プロフィールの項目のないシート',
      expected: {
        player: '',
        level: '',
        race: '',
        gender: '',
        age: '',
        mainClass: '',
        supportClass: '',
        titleClass: '',
        guild: '',
        note: '',
      },
      params: [withoutKeys('V_level', 'SL_shuzoku', 'sex', 'age', 'main_class', 'support_class', 'pc_making_memo')],
    },
  ])('$name のプロフィールは、どの値も空の文字（境界値）', ({ expected, params }) => {
    const actual = read(...params).profile;
    expect(actual).toEqual(expected);
  });

  it('種族の選択肢の表の、名前のある全部の番号（1 から 9 の 9 つ）を重ねずに当てる', () => {
    expect(new Set(RACE_TABLE_CASES.map(({ params: [number] }) => number)).size).toBe(9);
  });

  it.each(RACE_TABLE_CASES)(
    '種族の選択の番号が $params のシートの種族は $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = raceOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<RaceCase>([
    // 種族の選択肢の表の、空の選択肢
    { expected: '', params: ['0'] },
  ])('種族の選択の番号が $params のシートの種族は $expected（境界値）', ({ expected, params }) => {
    const actual = raceOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<RaceCase>([
    // 「種族の選択肢の表の番号」を破る（表の最後の番号のすぐ外）
    { expected: '', params: ['10'] },
    // 「種族の選択肢の表の番号と書かれたまま同じ」を破る（前に空白）
    { expected: '', params: [' 1'] },
    // 「種族の選択肢の表の番号」を破る（空の文字）
    { expected: '', params: [''] },
  ])('定義の外の種族の選択の番号 $params のシートの種族は $expected（エラーケース）', ({ expected, params }) => {
    const actual = raceOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<ReadCase<string>>([
    {
      name: '手書きの印があり、手で書いた種族が「試しの種族」で、選択の番号が 2 のシート',
      expected: '試しの種族',
      params: [withValues({ shuzoku_manual_input: '1', manual_shuzoku: '試しの種族', SL_shuzoku: '2' })],
    },
  ])('$name の種族は、手で書いた種族の「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = read(...params).profile.race;
    expect(actual).toBe(expected);
  });

  it.each<ReadCase<string>>([
    {
      name: '手書きの印が空の文字で、手で書いた種族が「試しの種族」で、選択の番号が 2 のシート',
      expected: 'エルダナーン',
      params: [withValues({ shuzoku_manual_input: '', manual_shuzoku: '試しの種族', SL_shuzoku: '2' })],
    },
    {
      name: '手書きの印の項目がなく、手で書いた種族が「試しの種族」で、選択の番号が 2 のシート',
      expected: 'エルダナーン',
      params: [withValues({ manual_shuzoku: '試しの種族', SL_shuzoku: '2' })],
    },
  ])('$name の種族は、選択の番号の種族の「$expected」（境界値）', ({ expected, params }) => {
    const actual = read(...params).profile.race;
    expect(actual).toBe(expected);
  });

  it.each<ReadCase<string>>([
    {
      name: '手書きの印があり、手で書いた種族が空の文字で、選択の番号が 2 のシート',
      expected: '',
      params: [withValues({ shuzoku_manual_input: '1', manual_shuzoku: '', SL_shuzoku: '2' })],
    },
    {
      name: 'パーソナルデータの種族が「エルダナーン」で、選択の番号が 1 のシート',
      expected: 'ヒューリン',
      params: [withValues({ shuzoku: 'エルダナーン', SL_shuzoku: '1' })],
    },
  ])('$name の種族は「$expected」（間違えやすいケース）', ({ expected, params }) => {
    const actual = read(...params).profile.race;
    expect(actual).toBe(expected);
  });
});

describe('基本の項目（アリアンロッド2E の仕様書「基本の項目」）', () => {
  it.each<ReadCase<string>>([
    {
      name: 'シートの番号が 1234567 の土台のシート',
      expected: 'https://charasheet.vampire-blood.net/1234567',
      params: [],
    },
  ])('$name のシートのアドレスは、表示画面のアドレスの「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = read(...params).sheetUrl;
    expect(actual).toBe(expected);
  });

  it.each<ReadCase<string>>([
    { name: 'シートの番号が空の文字のシート', expected: '', params: [withValues({ data_id: '' })] },
  ])('$name のシートのアドレスは「$expected」（境界値）', ({ expected, params }) => {
    const actual = read(...params).sheetUrl;
    expect(actual).toBe(expected);
  });
});
