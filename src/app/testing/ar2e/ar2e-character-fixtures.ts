/**
 * 架空のアリアンロッド2E のキャラクター。
 *
 * アリアンロッド2E のコマの中身の組み立てのテストに渡すキャラクターを、読み手を通さずに作る。
 * どの値も入った土台と、どの値も空の土台と、スキルと手と装備の表を作る道具を持つ。値はどれも架空の値。
 */
import type {
  Ar2eAbilityId,
  Ar2eCharacter,
  Ar2eCheckId,
  Ar2eEquipmentRow,
  Ar2eEquipmentRowId,
  Ar2eHand,
  Ar2eSkill,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';

/** 能力値の識別子 */
const ABILITY_IDS: readonly Ar2eAbilityId[] = ['str', 'dex', 'agi', 'int', 'sen', 'mnd', 'luk'];

/** 判定の識別子 */
const CHECK_IDS: readonly Ar2eCheckId[] = [
  ...ABILITY_IDS,
  'trapDetect',
  'trapRelease',
  'dangerDetect',
  'enemyLore',
  'appraisal',
  'magic',
  'song',
  'alchemy',
];

/** 装備の表の行の識別子（仕様書の行の順） */
const EQUIPMENT_ROW_IDS: readonly Ar2eEquipmentRowId[] = [
  'right',
  'left',
  'head',
  'body',
  'support',
  'accessory',
  'skill',
  'other',
];

/**
 * スキルの表の 1 行を作る。書かない値は空の文字にする。
 *
 * @param values 書く値
 * @returns スキルの表の 1 行
 */
export function ar2eSkill(values: Partial<Ar2eSkill>): Ar2eSkill {
  return {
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
    ...values,
  };
}

/**
 * 手に持つものを作る。書かない値は空の文字にする。
 *
 * @param values 書く値
 * @returns 手に持つもの
 */
export function ar2eHand(values: Partial<Ar2eHand>): Ar2eHand {
  return { name: '', type: '', attack: '', ...values };
}

/**
 * 装備の表を作る。書かない欄は空の文字にする。
 *
 * @param cells 行ごとの書く欄
 * @returns 装備の表
 */
export function ar2eEquipment(
  cells: Partial<Record<Ar2eEquipmentRowId, Partial<Ar2eEquipmentRow>>> = {}
): Record<Ar2eEquipmentRowId, Ar2eEquipmentRow> {
  return Object.fromEntries(
    EQUIPMENT_ROW_IDS.map((id) => [id, { attack: '', physicalDefense: '', magicalDefense: '', ...cells[id] }])
  ) as Record<Ar2eEquipmentRowId, Ar2eEquipmentRow>;
}

/** どの値も入った土台のキャラクター */
const FULL_CHARACTER: Ar2eCharacter = {
  resources: { hp: '40', mp: '30', fate: '5', fateLimit: '3' },
  abilities: {
    str: { base: '11', bonus: '1' },
    dex: { base: '12', bonus: '2' },
    agi: { base: '13', bonus: '3' },
    int: { base: '14', bonus: '4' },
    sen: { base: '15', bonus: '5' },
    mnd: { base: '16', bonus: '6' },
    luk: { base: '17', bonus: '7' },
  },
  checks: {
    str: { dice: '2', modifier: '4' },
    dex: { dice: '2', modifier: '5' },
    agi: { dice: '2', modifier: '6' },
    int: { dice: '2', modifier: '7' },
    sen: { dice: '2', modifier: '8' },
    mnd: { dice: '2', modifier: '9' },
    luk: { dice: '2', modifier: '10' },
    trapDetect: { dice: '2', modifier: '11' },
    trapRelease: { dice: '2', modifier: '12' },
    dangerDetect: { dice: '2', modifier: '13' },
    enemyLore: { dice: '2', modifier: '14' },
    appraisal: { dice: '2', modifier: '15' },
    magic: { dice: '3', modifier: '16' },
    song: { dice: '2', modifier: '17' },
    alchemy: { dice: '2', modifier: '18' },
  },
  battle: {
    accuracy: { dice: '2', total: '7', right: '6', left: '5' },
    attack: { dice: '2', total: '20', right: '12', left: '8' },
    evasion: { dice: '2', modifier: '6' },
    physicalDefense: '8',
    magicalDefense: '4',
    initiative: '9',
    movement: '12',
  },
  hands: {
    right: { name: '試しの剣', type: '片手剣', attack: '6' },
    left: { name: '試しの短剣', type: '短剣', attack: '2' },
  },
  handedness: '合計しない',
  equipment: ar2eEquipment(),
  skills: [
    ar2eSkill({
      name: '試しの術',
      source: 'メイジ',
      category: '魔術',
      level: '1',
      timing: 'メジャー',
      check: '魔術判定',
      target: '単体',
      range: '20m',
      cost: '4',
      effect: '試しの魔法ダメージ',
    }),
    ar2eSkill({
      name: '試しの一撃',
      source: 'ウォーリア',
      level: '2',
      timing: 'メジャー',
      check: '命中判定',
      target: '単体',
      range: '武器',
      cost: '3',
      effect: '試しの攻撃',
    }),
    ar2eSkill({
      name: '試しの構え',
      source: '一般',
      level: '1',
      timing: 'セットアップ/メイキング',
      check: '自動成功',
      target: '自身',
      range: 'なし',
      cost: '0',
      effect: '試しの命中の上昇',
    }),
    ar2eSkill({ name: '試しの知恵', source: '種族', timing: 'パッシブ', effect: '試しの知力の上昇' }),
    ar2eSkill({ timing: 'マイナー', effect: '名前のない行' }),
  ],
  belongings: {
    money: '100',
    content: '試しのポーション',
    items: [{ name: '試しの薬草', weight: '1', price: '10', notes: '試しの効果' }],
  },
  geises: [
    { name: '試しの誓い', growth: '1', note: '試しの束縛' },
    { name: '', growth: '', note: '' },
  ],
  connections: [
    { name: '試しの友', relation: '友人', note: '試しの備考' },
    { name: '', relation: '', note: '' },
  ],
  profile: {
    player: '試しのPL',
    level: '5',
    race: 'ヒューリン',
    gender: '女',
    age: '18',
    mainClass: 'メイジ',
    supportClass: 'サモナー',
    titleClass: '試しの称号',
    guild: '試しのギルド',
    note: '試しのメモ',
  },
  sheetUrl: 'https://example.com/ar2e/1',
};

/** どの値も空の土台のキャラクター。合計の仕方は「合計しない」 */
const EMPTY_CHARACTER: Ar2eCharacter = {
  resources: { hp: '', mp: '', fate: '', fateLimit: '' },
  abilities: recordOf(ABILITY_IDS, { base: '', bonus: '' }),
  checks: recordOf(CHECK_IDS, { dice: '', modifier: '' }),
  battle: {
    accuracy: { dice: '', total: '', right: '', left: '' },
    attack: { dice: '', total: '', right: '', left: '' },
    evasion: { dice: '', modifier: '' },
    physicalDefense: '',
    magicalDefense: '',
    initiative: '',
    movement: '',
  },
  hands: { right: ar2eHand({}), left: ar2eHand({}) },
  handedness: '合計しない',
  equipment: ar2eEquipment(),
  skills: [],
  belongings: { money: '', content: '', items: [] },
  geises: [],
  connections: [],
  profile: {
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
  sheetUrl: '',
};

/**
 * どの値も入った土台のキャラクターの、直下の項目を上書きしたキャラクターを作る。
 *
 * @param changes 上書きする直下の項目
 * @returns アリアンロッド2E のキャラクター
 */
export function ar2eCharacter(changes: Partial<Ar2eCharacter> = {}): Ar2eCharacter {
  return { ...FULL_CHARACTER, ...changes };
}

/**
 * どの値も空の土台のキャラクターの、直下の項目を上書きしたキャラクターを作る。
 *
 * @param changes 上書きする直下の項目
 * @returns アリアンロッド2E のキャラクター
 */
export function emptyAr2eCharacter(changes: Partial<Ar2eCharacter> = {}): Ar2eCharacter {
  return { ...EMPTY_CHARACTER, ...changes };
}

/**
 * 識別子ごとに同じ値を持つ組を作る。
 *
 * @param ids 識別子
 * @param value 値
 * @returns 識別子ごとの値
 */
function recordOf<Id extends string, Value>(ids: readonly Id[], value: Value): Record<Id, Value> {
  return Object.fromEntries(ids.map((id) => [id, value])) as Record<Id, Value>;
}
