/**
 * 保管所の神我狩の読み手。
 *
 * 保管所の記録から神我狩のキャラクターを読む。保管所のデータの項目とキャラクターの値の対応を持ち、
 * 種族の型と称号のタイプと武器の用法とカテゴリの隠れた欄の番号を、保管所の選択肢の表で言葉に戻し、
 * 武器の装備を番号でチェックの有無にする。表の行は全部読み、ほかの値は加工しない。
 * アックスの書き方と半角への読み替えは持たない。
 */
import type { CharasheetRecord } from '@axe/domain/character/import/charasheet-record';
import type { SheetImportRecord } from '@axe/domain/character/import/sheet-import-site-record';
import type {
  KamigakariAbilityId,
  KamigakariAbilityValues,
  KamigakariCharacter,
  KamigakariConnection,
  KamigakariItem,
  KamigakariProfile,
  KamigakariTalent,
  KamigakariWeapon,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';

/** 種族の型の番号（`shuzoku_type_id`）と言葉 */
const SPECIES_TYPES: ReadonlyMap<string, string> = new Map([
  ['0', ''],
  ['1', '戦士'],
  ['2', '汎用'],
  ['3', '魔法'],
]);

/** メイン称号のタイプの番号（`main_class_type_id`）と言葉 */
const MAIN_TITLE_TYPES: ReadonlyMap<string, string> = new Map([
  ['0', 'A'],
  ['1', 'B'],
]);

/** サブ称号のタイプの番号（`sub_class_type_id`）と言葉。番号の振り方がメイン称号と違う */
const SUB_TITLE_TYPES: ReadonlyMap<string, string> = new Map([
  ['1', 'A'],
  ['2', 'B'],
]);

/** 能力値と、能力基本値（`NK<番号>`）と判定値（`NB<番号>`）の項目の番号 */
const ABILITY_NUMBERS: Readonly<Record<KamigakariAbilityId, number>> = {
  body: 1,
  agility: 2,
  intellect: 3,
  spirit: 4,
  luck: 5,
};

/** 武器の用法の番号（`arms_yoho`）と言葉 */
const ARMS_GRIPS: ReadonlyMap<string, string> = new Map([
  ['0', '片手'],
  ['1', '両手'],
]);

/** 武器のカテゴリの番号（`arms_cate`）と言葉 */
const ARMS_CATEGORIES: ReadonlyMap<string, string> = new Map([
  ['0', ''],
  ['1', '肉弾/剣'],
  ['2', '肉弾/槍'],
  ['3', '肉弾/斧'],
  ['4', '肉弾/槌'],
  ['5', '射撃'],
  ['6', '射撃/※'],
  ['7', '魔法'],
  ['8', '盾'],
]);

/** 武器の装備のチェックがあることを表す番号（`arms_is_equip`） */
const EQUIPPED_NUMBER = '1';

/**
 * 保管所の記録から神我狩のキャラクターを読む。値は記録が返したまま持ち、表は全部の行を読む。
 * 選択の欄の番号は選択肢の表で言葉にし、表にない番号は空の文字にする。シートのアドレスは記録の表示画面のアドレス。
 *
 * @param record 保管所の記録
 * @returns 神我狩のキャラクター
 */
export function readCharasheetKamigakariCharacter(record: CharasheetRecord): KamigakariCharacter {
  return {
    life: record.text('NP9'),
    initiative: record.text('act'),
    movement: record.text('ido'),
    fullMovement: record.text('zenryoku_ido'),
    armor: record.text('def'),
    barrier: record.text('mdef'),
    abilities: abilitiesOf(record),
    battle: {
      accuracy: record.text('NP1'),
      evasion: record.text('kaihi'),
      activation: record.text('NP3'),
      resistance: record.text('NP4'),
      insight: record.text('NP5'),
      physicalDamage: record.text('NP6'),
      magicalDamage: record.text('NP7'),
    },
    dualAttack: { accuracy: record.text('arms_total_hit'), damage: record.text('arms_total_damage') },
    weapons: record.rows('arms').map(weaponOf),
    talents: record.rows('skill').map(talentOf),
    items: record.rows('item').map(itemOf),
    connections: record.rows('cone').map(connectionOf),
    profile: profileOf(record),
  };
}

/**
 * 能力値ごとに、能力基本値（`NK<番号>`）と判定値（`NB<番号>`）を読む。
 *
 * @param record 保管所の記録
 * @returns 能力値ごとの、能力基本値と判定値
 */
function abilitiesOf(record: CharasheetRecord): Record<KamigakariAbilityId, KamigakariAbilityValues> {
  const valuesOf = (id: KamigakariAbilityId): KamigakariAbilityValues => ({
    base: record.text(`NK${ABILITY_NUMBERS[id]}`),
    check: record.text(`NB${ABILITY_NUMBERS[id]}`),
  });
  return {
    body: valuesOf('body'),
    agility: valuesOf('agility'),
    intellect: valuesOf('intellect'),
    spirit: valuesOf('spirit'),
    luck: valuesOf('luck'),
  };
}

/**
 * 武器と盾の表の行を読む。用法とカテゴリは番号を選択肢の表で言葉にし、装備は番号でチェックの有無にする。
 *
 * @param row 武器と盾の表の行の記録
 * @returns 武器と盾の表の行
 */
function weaponOf(row: SheetImportRecord): KamigakariWeapon {
  return {
    name: row.text('name'),
    equipped: row.text('is_equip') === EQUIPPED_NUMBER,
    grip: choiceOf(ARMS_GRIPS, row.text('yoho')),
    category: choiceOf(ARMS_CATEGORIES, row.text('cate')),
    range: row.text('range'),
    target: row.text('target'),
    resist: row.text('resist'),
    accuracy: row.text('hit'),
    damage: row.text('damage'),
    notes: row.text('memo'),
  };
}

/**
 * 特性とタレントの表の行を読む。
 *
 * @param row 特性とタレントの表の行の記録
 * @returns 特性とタレントの表の行
 */
function talentOf(row: SheetImportRecord): KamigakariTalent {
  return {
    name: row.text('name'),
    timing: row.text('timing'),
    range: row.text('range'),
    target: row.text('taisho'),
    cost: row.text('cost'),
    limit: row.text('limit'),
    effect: row.text('memo'),
    source: row.text('shozoku'),
  };
}

/**
 * 所持品の表の行を読む。
 *
 * @param row 所持品の表の行の記録
 * @returns 所持品の表の行
 */
function itemOf(row: SheetImportRecord): KamigakariItem {
  return { name: row.text('name'), count: row.text('num'), notes: row.text('memo') };
}

/**
 * コネクションの表の行を読む。
 *
 * @param row コネクションの表の行の記録
 * @returns コネクションの表の行
 */
function connectionOf(row: SheetImportRecord): KamigakariConnection {
  return { name: row.text('name'), relation: row.text('kankei') };
}

/**
 * プロフィールを読む。種族の型と称号のタイプは番号の項目（`shuzoku_type_id`、`main_class_type_id`、
 * `sub_class_type_id`）を選択肢の表で言葉にする。シートのアドレスは記録の表示画面のアドレス。
 *
 * @param record 保管所の記録
 * @returns プロフィール
 */
function profileOf(record: CharasheetRecord): KamigakariProfile {
  return {
    level: record.text('Level'),
    species: record.text('manual_shuzoku'),
    speciesType: choiceOf(SPECIES_TYPES, record.text('shuzoku_type_id')),
    mainTitle: record.text('main_class'),
    mainTitleType: choiceOf(MAIN_TITLE_TYPES, record.text('main_class_type_id')),
    subTitle: record.text('support_class'),
    subTitleType: choiceOf(SUB_TITLE_TYPES, record.text('sub_class_type_id')),
    surfaceJob: record.text('omote_face'),
    organization: record.text('shuzoku'),
    sex: record.text('sex'),
    age: record.text('age'),
    lifePath: {
      origin: record.text('shutuji_name'),
      markPosition: record.text('kyougu_name'),
      markShape: record.text('shape_name'),
      purpose: record.text('unmei_name'),
    },
    money: record.text('money'),
    memo: record.text('pc_making_memo'),
    sheetUrl: record.sheetUrl(),
  };
}

/**
 * 選択の欄の番号を、選択肢の表で言葉にする。番号は書かれたまま引く。
 *
 * @param choices 選択肢の表（番号と言葉）
 * @param id 選択の欄の番号
 * @returns 表にある番号なら言葉。ほかの番号は空の文字
 */
function choiceOf(choices: ReadonlyMap<string, string>, id: string): string {
  return choices.get(id) ?? '';
}
