/**
 * キャラクター保管所の神我狩の読み手。
 *
 * キャラクター保管所の記録を、神我狩のキャラクターに読み替える。選択の欄の番号を数として読んで（空の文字は 0、
 * 全角の数字は半角に直す）、ルールの言葉にする。欄の並べ方とアックスの書き方は持たない。
 */
import { CharasheetRecord, CharasheetTableRow } from '@axe/domain/character/import/charasheet-record';
import { readSheetNumber, readSheetNumberOfAnyWidth } from '@axe/domain/character/import/sheet-number';
import {
  KAMIGAKARI_ABILITIES,
  KamigakariAbilityId,
  KamigakariArmsCategory,
  KamigakariArmsGrip,
  KamigakariSpeciesType,
  KamigakariTitleType,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-catalog';
import {
  KamigakariAbilityValues,
  KamigakariCharacter,
  KamigakariProfile,
  KamigakariWeapon,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';

/** 種族の型の番号（`shuzoku_type_id`）と、型 */
const SPECIES_TYPES: ReadonlyMap<number, KamigakariSpeciesType> = new Map([
  [1, '戦士'],
  [2, '汎用'],
  [3, '魔法'],
]);

/** メイン称号のタイプの番号（`main_class_type_id`）と、タイプ */
const MAIN_TITLE_TYPES: ReadonlyMap<number, KamigakariTitleType> = new Map([
  [0, 'A'],
  [1, 'B'],
]);

/** サブ称号のタイプの番号（`sub_class_type_id`）と、タイプ。番号の振り方がメイン称号と違う */
const SUB_TITLE_TYPES: ReadonlyMap<number, KamigakariTitleType> = new Map([
  [1, 'A'],
  [2, 'B'],
]);

/** サブ称号のタイプの番号のうち、メイン称号のタイプの反対を表す番号 */
const SUB_TITLE_TYPE_OPPOSITE = 0;

/** 称号のタイプと、その反対のタイプ */
const OPPOSITE_TITLE_TYPES: Readonly<Record<KamigakariTitleType, KamigakariTitleType>> = { A: 'B', B: 'A' };

/** 能力値と、能力基本値（`NK<番号>`）と判定値（`NB<番号>`）の項目の番号 */
const ABILITY_NUMBERS: Readonly<Record<KamigakariAbilityId, number>> = {
  body: 1,
  agility: 2,
  intellect: 3,
  spirit: 4,
  luck: 5,
};

/** 武器の用法の番号（`arms_yoho`）と、用法。空の番号も片手 */
const ARMS_GRIPS: ReadonlyMap<string, KamigakariArmsGrip> = new Map([
  ['', '片手'],
  ['0', '片手'],
  ['1', '両手'],
]);

/** 武器のカテゴリの番号（`arms_cate`）と、カテゴリ */
const ARMS_CATEGORIES: ReadonlyMap<string, KamigakariArmsCategory> = new Map([
  ['1', '肉弾/剣'],
  ['2', '肉弾/槍'],
  ['3', '肉弾/斧'],
  ['4', '肉弾/槌'],
  ['5', '射撃'],
  ['6', '射撃/※'],
  ['7', '魔法'],
  ['8', '盾'],
]);

/**
 * キャラクター保管所の神我狩の記録を、神我狩のキャラクターに読む。
 *
 * @param record キャラクター保管所の記録
 * @returns 神我狩のキャラクター
 */
export function readCharasheetKamigakariCharacter(record: CharasheetRecord): KamigakariCharacter {
  return {
    name: record.displayedName(),
    // キャラクター保管所のデータに、色の項目がないため
    color: '',
    life: record.number('NP9'),
    initiative: record.number('act'),
    movement: record.number('ido'),
    fullMovement: record.number('zenryoku_ido'),
    armor: record.number('def'),
    barrier: record.number('mdef'),
    abilities: abilitiesOf(record),
    battle: {
      accuracy: record.number('NP1'),
      evasion: record.number('kaihi'),
      activation: record.number('NP3'),
      resistance: record.number('NP4'),
      insight: record.number('NP5'),
      physicalDamage: record.number('NP6'),
      magicalDamage: record.number('NP7'),
    },
    dualAttack: { accuracy: record.number('arms_total_hit'), damage: record.number('arms_total_damage') },
    weapons: record.namedTableRows('arms').map(weaponOf),
    talents: record.namedTableRows('skill').map((row) => ({
      name: row('name'),
      timing: row('timing'),
      range: row('range'),
      target: row('taisho'),
      cost: row('cost'),
      limit: row('limit'),
      effect: row('memo'),
      source: row('shozoku'),
    })),
    items: record
      .namedTableRows('item')
      .map((row) => ({ name: row('name'), count: readSheetNumber(row('num')), notes: row('memo') })),
    connections: record.namedTableRows('cone').map((row) => ({ name: row('name'), relation: row('kankei') })),
    profile: profileOf(record),
  };
}

/**
 * 能力値ごとに、能力基本値（`NK<番号>`）と判定値（`NB<番号>`）を読む。
 *
 * @param record キャラクター保管所の記録
 * @returns 能力値ごとの、能力基本値と判定値
 */
function abilitiesOf(record: CharasheetRecord): Record<KamigakariAbilityId, KamigakariAbilityValues> {
  return Object.fromEntries(
    KAMIGAKARI_ABILITIES.map((ability) => {
      const number = ABILITY_NUMBERS[ability.id];
      return [ability.id, { base: record.number(`NK${number}`), check: record.number(`NB${number}`) }];
    })
  ) as Record<KamigakariAbilityId, KamigakariAbilityValues>;
}

/**
 * 武器と盾の表の 1 行を、武器に読む。装備・用法・カテゴリは番号を言葉にし、ない番号はなしにする。
 *
 * @param row 武器と盾の表の 1 行
 * @returns 武器
 */
function weaponOf(row: CharasheetTableRow): KamigakariWeapon {
  return {
    name: row('name'),
    equipped: (choiceNumberOf(row('is_equip')) ?? 0) > 0,
    grip: ARMS_GRIPS.get(row('yoho')) ?? null,
    category: ARMS_CATEGORIES.get(row('cate')) ?? null,
    range: row('range'),
    target: row('target'),
    resist: row('resist'),
    accuracy: row('hit'),
    damage: row('damage'),
    notes: row('memo'),
  };
}

/**
 * プロフィールを読む。種族の型と称号のタイプは、番号の項目（`shuzoku_type_id`、`main_class_type_id`、
 * `sub_class_type_id`）から読む。
 *
 * @param record キャラクター保管所の記録
 * @returns プロフィール
 */
function profileOf(record: CharasheetRecord): KamigakariProfile {
  const mainTitleType = choiceOf(MAIN_TITLE_TYPES, record.text('main_class_type_id'));
  return {
    level: record.number('Level'),
    species: record.text('manual_shuzoku'),
    speciesType: choiceOf(SPECIES_TYPES, record.text('shuzoku_type_id')),
    mainTitle: record.text('main_class'),
    mainTitleType,
    subTitle: record.text('support_class'),
    subTitleType: subTitleTypeOf(choiceNumberOf(record.text('sub_class_type_id')), mainTitleType),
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
    money: record.number('money'),
    memo: record.text('pc_making_memo'),
    sheetUrl: record.viewUrl(),
  };
}

/**
 * サブ称号のタイプを読む。番号が、メイン称号の反対を表す番号なら、メイン称号のタイプの反対にする。
 *
 * @param id サブ称号のタイプの番号。数として読めなければ null
 * @param mainTitleType メイン称号のタイプ。なしなら null
 * @returns サブ称号のタイプ。番号がタイプに当たらないときと、反対にするメイン称号のタイプがないときは null
 */
function subTitleTypeOf(id: number | null, mainTitleType: KamigakariTitleType | null): KamigakariTitleType | null {
  // キャラクター保管所の表示画面は、この番号のとき、メイン称号の反対のタイプを選ぶため
  if (id === SUB_TITLE_TYPE_OPPOSITE) return mainTitleType === null ? null : OPPOSITE_TITLE_TYPES[mainTitleType];
  return id === null ? null : (SUB_TITLE_TYPES.get(id) ?? null);
}

/**
 * 選択の欄の番号を、選択肢の言葉にする。
 *
 * @param choices 番号と言葉
 * @param text 番号の文字（書かれたまま。ない番号は空）
 * @returns 言葉。番号が数として読めないときと、どの番号にも当たらないときは null
 */
function choiceOf<T>(choices: ReadonlyMap<number, T>, text: string): T | null {
  const number = choiceNumberOf(text);
  return number === null ? null : (choices.get(number) ?? null);
}

/**
 * 選択の欄の番号を、数として読む。空の文字は 0 にし、全角の数字は半角に直してから読む。
 *
 * @param text 番号の文字（書かれたまま。ない番号は空）
 * @returns 番号。数として読めなければ null
 */
function choiceNumberOf(text: string): number | null {
  // キャラクター保管所の表示画面が、番号をこの読み方で読んで選択の欄を選ぶため
  return text === '' ? 0 : readSheetNumberOfAnyWidth(text);
}
