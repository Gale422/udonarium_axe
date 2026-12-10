/**
 * ゆとシートのアリアンロッド2E の読み手。
 *
 * ゆとシートの記録からアリアンロッド2E のキャラクターを読む。ゆとシートのデータの項目とキャラクターの値の対応を持ち、
 * 種族が自由記入なら自由記入の種族を読み、スキルの取得元の記号を作成画面の選択肢の言葉に戻し、
 * 右手と左手の合計の仕方を決める。表の行は全部読み、ほかの値は加工しない。
 * アックスの書き方と半角への読み替えは持たない。
 */
import type { SheetImportRecord } from '@axe/domain/character/import/sheet-import-site-record';
import { isDecimalNumber } from '@axe/domain/character/import/sheet-number';
import type {
  Ar2eAbilityId,
  Ar2eBattle,
  Ar2eCharacter,
  Ar2eCheckId,
  Ar2eConnection,
  Ar2eEquipmentRow,
  Ar2eEquipmentRowId,
  Ar2eGeis,
  Ar2eHand,
  Ar2eHandedness,
  Ar2eProfile,
  Ar2eSkill,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import type { YtsheetRecord } from '@axe/domain/character/import/ytsheet-record';

/** 能力値と、ゆとシートの項目名に入る記号 */
const ABILITY_KEYS: Readonly<Record<Ar2eAbilityId, string>> = {
  str: 'Str',
  dex: 'Dex',
  agi: 'Agi',
  int: 'Int',
  sen: 'Sen',
  mnd: 'Mnd',
  luk: 'Luk',
};

/** 判定と、ゆとシートの項目名に入る記号。能力値の判定は、能力値の記号 */
const CHECK_KEYS: Readonly<Record<Ar2eCheckId, string>> = {
  ...ABILITY_KEYS,
  trapDetect: 'TrapDetect',
  trapRelease: 'TrapRelease',
  dangerDetect: 'DangerDetect',
  enemyLore: 'EnemyLore',
  appraisal: 'Appraisal',
  magic: 'Magic',
  song: 'Song',
  alchemy: 'Alchemy',
};

/** 右手と左手の合計の仕方の番号（`handedness`）と言葉 */
const HANDEDNESS_WORDS: ReadonlyMap<string, Ar2eHandedness> = new Map<string, Ar2eHandedness>([
  ['1', '合計しない'],
  ['2', '両手を合計'],
  ['3', '命中のみ合計'],
  ['4', '全部表示'],
]);

/** 合計の仕方の番号が表にないときの合計の仕方。番号が空の文字のときも同じ */
const HANDEDNESS_WHEN_UNSET: Ar2eHandedness = '合計しない';

/** 右手の命中の値が 10 進の数でないシートの合計の仕方 */
const HANDEDNESS_WITHOUT_HAND_VALUES: Ar2eHandedness = '両手を合計';

/** スキルの取得元の記号と、ゆとシートの作成画面の選択肢の言葉 */
const SKILL_SOURCE_WORDS: ReadonlyMap<string, string> = new Map([
  ['general', '一般'],
  ['race', '種族'],
  ['style', '流派'],
  ['faith', '天恵'],
  ['geis', '誓約'],
  ['add', '他スキル'],
  ['power', 'パワー(共通)'],
  ['another', '異才'],
]);

/** 種族が自由記入であることを表す、種族の項目の値 */
const FREE_RACE = 'free';

/** スキルの表の行の数の項目名（見る順）。古いシートは 2 つ目の名前を持つ */
const SKILL_COUNT_ITEMS = ['skillNum', 'skillsNum'] as const;

/** 誓約の表の行の数の項目名（見る順）。古いシートは 2 つ目の名前を持つ */
const GEIS_COUNT_ITEMS = ['geisNum', 'geisesNum'] as const;

/** コネクションの表の行の数の項目名（見る順）。古いシートは 2 つ目の名前を持つ */
const CONNECTION_COUNT_ITEMS = ['connectionNum', 'connectionsNum'] as const;

/** 欄がどれも空の文字の、装備の表の行 */
const EMPTY_EQUIPMENT_ROW: Ar2eEquipmentRow = { attack: '', physicalDefense: '', magicalDefense: '' };

/** ゆとシートの読み手が置く装備の表。どの行の欄も空の文字 */
const NO_EQUIPMENT: Readonly<Record<Ar2eEquipmentRowId, Ar2eEquipmentRow>> = {
  right: EMPTY_EQUIPMENT_ROW,
  left: EMPTY_EQUIPMENT_ROW,
  head: EMPTY_EQUIPMENT_ROW,
  body: EMPTY_EQUIPMENT_ROW,
  support: EMPTY_EQUIPMENT_ROW,
  accessory: EMPTY_EQUIPMENT_ROW,
  skill: EMPTY_EQUIPMENT_ROW,
  other: EMPTY_EQUIPMENT_ROW,
};

/**
 * ゆとシートの記録からアリアンロッド2E のキャラクターを読む。値は記録が返したまま持ち、表は全部の行を読む。
 * 種族が `free` なら自由記入の種族を読み、スキルの取得元の記号は選択肢の言葉にし、右手と左手の合計の仕方を決める。
 * 装備の表の欄はどれも空の文字にし、所持品の表は空の並びにする。シートのアドレスは記録のシートのアドレス。
 *
 * @param record ゆとシートの記録
 * @returns アリアンロッド2E のキャラクター
 */
export function readYtsheetAr2eCharacter(record: YtsheetRecord): Ar2eCharacter {
  return {
    resources: {
      hp: record.text('hpTotal'),
      mp: record.text('mpTotal'),
      fate: record.text('fateTotal'),
      fateLimit: record.text('fateLimit'),
    },
    abilities: scoresByKey(ABILITY_KEYS, (key) => ({
      base: record.text(`stt${key}Base`),
      bonus: record.text(`stt${key}Total`),
    })),
    checks: scoresByKey(CHECK_KEYS, (key) => ({
      dice: record.text(`roll${key}Dice`),
      modifier: record.text(`roll${key}`),
    })),
    battle: battleOf(record),
    hands: { right: handOf(record, 'HandR'), left: handOf(record, 'HandL') },
    handedness: handednessOf(record),
    equipment: NO_EQUIPMENT,
    skills: record.rows('skill', SKILL_COUNT_ITEMS).map(skillOf),
    belongings: { money: record.text('moneyTotal'), content: record.text('items'), items: [] },
    geises: record.rows('geis', GEIS_COUNT_ITEMS).map(geisOf),
    connections: record.rows('connection', CONNECTION_COUNT_ITEMS).map(connectionOf),
    profile: profileOf(record),
    sheetUrl: record.sheetUrl(),
  };
}

/**
 * 識別子ごとのゆとシートの記号の表から、識別子ごとの値の組を作る。
 *
 * @param keys 識別子ごとの、ゆとシートの項目名に入る記号
 * @param scoreOf 記号から値を作る関数
 * @returns 識別子ごとの値
 */
function scoresByKey<Id extends string, Score>(
  keys: Readonly<Record<Id, string>>,
  scoreOf: (key: string) => Score
): Record<Id, Score> {
  return Object.fromEntries(Object.entries<string>(keys).map(([id, key]) => [id, scoreOf(key)])) as Record<Id, Score>;
}

/**
 * 戦闘の値（命中、攻撃力、回避、防御力、行動値、移動力）を読む。
 *
 * @param record ゆとシートの記録
 * @returns 戦闘の値
 */
function battleOf(record: YtsheetRecord): Ar2eBattle {
  return {
    accuracy: {
      dice: record.text('battleDiceAcc'),
      total: record.text('battleTotalAcc'),
      right: record.text('battleTotalAccR'),
      left: record.text('battleTotalAccL'),
    },
    attack: {
      dice: record.text('battleDiceAtk'),
      total: record.text('battleTotalAtk'),
      right: record.text('battleTotalAtkR'),
      left: record.text('battleTotalAtkL'),
    },
    evasion: { dice: record.text('battleDiceEva'), modifier: record.text('battleTotalEva') },
    physicalDefense: record.text('battleTotalDef'),
    magicalDefense: record.text('battleTotalMDef'),
    initiative: record.text('battleTotalIni'),
    movement: record.text('battleTotalMove'),
  };
}

/**
 * 手に持つものの名前と種別と攻撃力を読む。
 *
 * @param record ゆとシートの記録
 * @param part 部位の記号（`HandR` か `HandL`）
 * @returns 手
 */
function handOf(record: YtsheetRecord, part: 'HandR' | 'HandL'): Ar2eHand {
  return {
    name: record.text(`armament${part}Name`),
    type: record.text(`armament${part}Type`),
    attack: record.text(`armament${part}Atk`),
  };
}

/**
 * 右手と左手の合計の仕方を決める。右手の命中（`battleTotalAccR`）が 10 進の数でなければ両手を合計し、
 * そうでなければ合計の仕方の番号を書かれたまま表で言葉にし、表にない番号は合計しない。
 *
 * @param record ゆとシートの記録
 * @returns 右手と左手の合計の仕方
 */
function handednessOf(record: YtsheetRecord): Ar2eHandedness {
  if (!isDecimalNumber(record.text('battleTotalAccR'))) return HANDEDNESS_WITHOUT_HAND_VALUES;
  return HANDEDNESS_WORDS.get(record.text('handedness')) ?? HANDEDNESS_WHEN_UNSET;
}

/**
 * スキルの表の行を読む。取得元は記号を選択肢の言葉にし、ほかの列は書かれたまま読む。
 *
 * @param row スキルの表の行の記録
 * @returns スキルの表の行
 */
function skillOf(row: SheetImportRecord): Ar2eSkill {
  return {
    name: row.text('Name'),
    source: skillSourceOf(row.text('Type')),
    category: row.text('Category'),
    level: row.text('Lv'),
    timing: row.text('Timing'),
    check: row.text('Roll'),
    target: row.text('Target'),
    range: row.text('Range'),
    cost: row.text('Cost'),
    requirement: row.text('Reqd'),
    effect: row.text('Note'),
  };
}

/**
 * スキルの取得元を読む。記号は選択肢の言葉にし、記号でない値（クラスの名前と空の文字）は書かれたまま返す。
 *
 * @param type 取得元の値
 * @returns 取得元の言葉
 */
function skillSourceOf(type: string): string {
  return SKILL_SOURCE_WORDS.get(type) ?? type;
}

/**
 * 誓約の表の行を読む。
 *
 * @param row 誓約の表の行の記録
 * @returns 誓約の表の行
 */
function geisOf(row: SheetImportRecord): Ar2eGeis {
  return { name: row.text('Name'), growth: row.text('Cost'), note: row.text('Note') };
}

/**
 * コネクションの表の行を読む。
 *
 * @param row コネクションの表の行の記録
 * @returns コネクションの表の行
 */
function connectionOf(row: SheetImportRecord): Ar2eConnection {
  return { name: row.text('Name'), relation: row.text('Relation'), note: row.text('Note') };
}

/**
 * プロフィールを読む。種族は自由記入なら自由記入の種族を読む。
 *
 * @param record ゆとシートの記録
 * @returns プロフィール
 */
function profileOf(record: YtsheetRecord): Ar2eProfile {
  return {
    player: record.text('playerName'),
    level: record.text('level'),
    race: raceOf(record),
    gender: record.text('gender'),
    age: record.text('age'),
    mainClass: record.text('classMain'),
    supportClass: record.text('classSupport'),
    titleClass: record.text('classTitle'),
    guild: record.text('guildName'),
    note: record.text('freeNote'),
  };
}

/**
 * 種族を読む。種族の値が書かれたまま `free` なら自由記入の種族（`raceFree`）を読む。
 *
 * @param record ゆとシートの記録
 * @returns 種族の名前
 */
function raceOf(record: YtsheetRecord): string {
  return record.text('race') === FREE_RACE ? record.text('raceFree') : record.text('race');
}
