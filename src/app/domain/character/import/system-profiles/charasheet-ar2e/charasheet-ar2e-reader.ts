/**
 * 保管所のアリアンロッド2E の読み手。
 *
 * 保管所の記録からアリアンロッド2E のキャラクターを読む。保管所のデータの項目とキャラクターの値の対応を持ち、
 * 種族の選択の番号を種族の選択肢の表で名前に戻し、命中の合計の有無から合計の仕方を決め、
 * スキルの 4 つの表を作成画面の順につなぐ。表の行は全部読み、ほかの値は加工しない。
 * アックスの書き方と半角への読み替えは持たない。
 */
import type { CharasheetRecord } from '@axe/domain/character/import/charasheet-record';
import type { SheetImportRecord } from '@axe/domain/character/import/sheet-import-site-record';
import { isDecimalNumber } from '@axe/domain/character/import/sheet-number';
import type {
  Ar2eAbilityId,
  Ar2eAbilityScore,
  Ar2eBattle,
  Ar2eCharacter,
  Ar2eCheckId,
  Ar2eCheckScore,
  Ar2eConnection,
  Ar2eEquipmentRow,
  Ar2eEquipmentRowId,
  Ar2eHand,
  Ar2eItem,
  Ar2eProfile,
  Ar2eSkill,
  Ar2eSpecialCheckId,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';

/** 能力値と、キャラクター保管所の能力値の番号 */
const ABILITY_NUMBERS: Readonly<Record<Ar2eAbilityId, number>> = {
  str: 1,
  dex: 2,
  agi: 3,
  int: 4,
  sen: 5,
  mnd: 6,
  luk: 7,
};

/** 特殊な判定と、キャラクター保管所の合計とダイス数の項目名 */
const SPECIAL_CHECK_KEYS: Readonly<Record<Ar2eSpecialCheckId, { readonly total: string; readonly dice: string }>> = {
  trapDetect: { total: 'THG1', dice: 'dice_wanatanti' },
  trapRelease: { total: 'THG2', dice: 'dice_wanakaijo' },
  dangerDetect: { total: 'THG3', dice: 'dice_kanti' },
  enemyLore: { total: 'THG4', dice: 'dice_sikibetu' },
  appraisal: { total: 'THG5', dice: 'dice_kantei' },
  magic: { total: 'THG6', dice: 'dice_majutu' },
  song: { total: 'THG7', dice: 'dice_juka' },
  alchemy: { total: 'THG8', dice: 'dice_renkin' },
};

/** 装備の表の行ごとの、キャラクター保管所の項目名の頭。攻撃力は `<頭>2`、物理防御は `<頭>4`、魔法防御は `<頭>5` */
const EQUIPMENT_ROW_PREFIXES: Readonly<Record<Ar2eEquipmentRowId, string>> = {
  right: 'BIR',
  left: 'BIL',
  head: 'BIH',
  body: 'BIB',
  support: 'BIS',
  accessory: 'BIA',
  skill: 'BSK',
  other: 'BOT',
};

/** キャラクター保管所の種族の選択の番号（`SL_shuzoku`）ごとの種族の名前 */
const RACE_NAMES: ReadonlyMap<string, string> = new Map([
  ['0', ''],
  ['1', 'ヒューリン'],
  ['2', 'エルダナーン'],
  ['3', 'ネヴァーフ'],
  ['4', 'フィルボル'],
  ['5', 'ヴァーナ'],
  ['6', 'ドゥアン'],
  ['7', 'エクスマキナ'],
  ['8', 'ドラゴネット'],
  ['9', 'アーシアン'],
]);

/** 値のない判定の振り方 */
const EMPTY_CHECK: Ar2eCheckScore = { dice: '', modifier: '' };

/**
 * 保管所の記録からアリアンロッド2E のキャラクターを読む。値は記録が返したまま持ち、表は全部の行を読む。
 * 種族の選択の番号は種族の選択肢の表で名前にし、表にない番号は空の文字にする。
 * 合計の仕方は、命中の合計が 10 進の数なら全部表示、ほかは合計しないにする。
 *
 * @param record 保管所の記録
 * @returns アリアンロッド2E のキャラクター
 */
export function readCharasheetAr2eCharacter(record: CharasheetRecord): Ar2eCharacter {
  const battle = battleOf(record);
  return {
    resources: {
      hp: record.text('NP8'),
      mp: record.text('NP9'),
      fate: record.text('V_fate'),
      // キャラクター保管所に、フェイト使用上限の項目がないため
      fateLimit: '',
    },
    abilities: abilitiesOf(record),
    checks: checksOf(record),
    battle,
    hands: { right: handOf(record, 'R'), left: handOf(record, 'L') },
    // キャラクター保管所には合計の仕方の項目がなく、作成画面は、右手と左手の種別が同じときだけ命中の合計を出すため
    handedness: isDecimalNumber(battle.accuracy.total) ? '全部表示' : '合計しない',
    equipment: equipmentOf(record),
    skills: skillsOf(record),
    belongings: { money: record.text('money'), content: '', items: record.rows('item').map(itemOf) },
    // キャラクター保管所に、誓約の項目がないため
    geises: [],
    connections: record.rows('cone').map(connectionOf),
    profile: profileOf(record),
    sheetUrl: record.sheetUrl(),
  };
}

/**
 * 能力値ごとに、基本値と能力値を読む。
 *
 * @param record 保管所の記録
 * @returns 能力値ごとの値
 */
function abilitiesOf(record: CharasheetRecord): Record<Ar2eAbilityId, Ar2eAbilityScore> {
  const scoreOf = (id: Ar2eAbilityId): Ar2eAbilityScore => ({
    base: record.text(`NK${ABILITY_NUMBERS[id]}`),
    bonus: record.text(`NP${ABILITY_NUMBERS[id]}`),
  });
  return {
    str: scoreOf('str'),
    dex: scoreOf('dex'),
    agi: scoreOf('agi'),
    int: scoreOf('int'),
    sen: scoreOf('sen'),
    mnd: scoreOf('mnd'),
    luk: scoreOf('luk'),
  };
}

/**
 * 判定ごとに、ダイス数と固定値を読む。特殊な判定の固定値は、その判定の合計。能力値の判定は値のない振り方にする。
 *
 * @param record 保管所の記録
 * @returns 判定ごとの振り方
 */
function checksOf(record: CharasheetRecord): Record<Ar2eCheckId, Ar2eCheckScore> {
  const specialOf = (id: Ar2eSpecialCheckId): Ar2eCheckScore => ({
    dice: record.text(SPECIAL_CHECK_KEYS[id].dice),
    modifier: record.text(SPECIAL_CHECK_KEYS[id].total),
  });
  return {
    // キャラクター保管所には、能力値の判定の項目がないため
    str: EMPTY_CHECK,
    dex: EMPTY_CHECK,
    agi: EMPTY_CHECK,
    int: EMPTY_CHECK,
    sen: EMPTY_CHECK,
    mnd: EMPTY_CHECK,
    luk: EMPTY_CHECK,
    trapDetect: specialOf('trapDetect'),
    trapRelease: specialOf('trapRelease'),
    dangerDetect: specialOf('dangerDetect'),
    enemyLore: specialOf('enemyLore'),
    appraisal: specialOf('appraisal'),
    magic: specialOf('magic'),
    song: specialOf('song'),
    alchemy: specialOf('alchemy'),
  };
}

/**
 * 戦闘の値（命中、攻撃力、回避、防御力、行動値、移動力）を読む。
 *
 * @param record 保管所の記録
 * @returns 戦闘の値
 */
function battleOf(record: CharasheetRecord): Ar2eBattle {
  return {
    accuracy: {
      dice: record.text('dice_meichu'),
      total: record.text('BSUM1T'),
      right: record.text('BSUM1R'),
      left: record.text('BSUM1L'),
    },
    attack: {
      dice: record.text('dice_attack'),
      total: record.text('BSUM2T'),
      right: record.text('BSUM2R'),
      left: record.text('BSUM2L'),
    },
    evasion: { dice: record.text('dice_kaihi'), modifier: record.text('BSUM3') },
    physicalDefense: record.text('BSUM4'),
    magicalDefense: record.text('BSUM5'),
    initiative: record.text('BSUM6'),
    movement: record.text('BSUM7'),
  };
}

/**
 * 手に持つものの名前と種別と攻撃力の欄を読む。
 *
 * @param record 保管所の記録
 * @param part 部位の記号（右手は `R`、左手は `L`）
 * @returns 手
 */
function handOf(record: CharasheetRecord, part: 'R' | 'L'): Ar2eHand {
  return { name: record.text(`I${part}_name`), type: record.text(`I${part}_type`), attack: record.text(`BI${part}2`) };
}

/**
 * 装備の表の 8 行と 3 列の欄を読む。
 *
 * @param record 保管所の記録
 * @returns 行ごとの攻撃力と物理防御と魔法防御の欄
 */
function equipmentOf(record: CharasheetRecord): Record<Ar2eEquipmentRowId, Ar2eEquipmentRow> {
  const rowOf = (id: Ar2eEquipmentRowId): Ar2eEquipmentRow => ({
    attack: record.text(`${EQUIPMENT_ROW_PREFIXES[id]}2`),
    physicalDefense: record.text(`${EQUIPMENT_ROW_PREFIXES[id]}4`),
    magicalDefense: record.text(`${EQUIPMENT_ROW_PREFIXES[id]}5`),
  });
  return {
    right: rowOf('right'),
    left: rowOf('left'),
    head: rowOf('head'),
    body: rowOf('body'),
    support: rowOf('support'),
    accessory: rowOf('accessory'),
    skill: rowOf('skill'),
    other: rowOf('other'),
  };
}

/**
 * スキルの 4 つの表を、作成画面の順（種族スキル、最初のメインクラスのスキル、スキル、一般スキル）につなぎ、全部の行を読む。
 * 種族スキルの SL は空、最初のメインクラスのスキルの SL は `V_mcls_skill_lv`、ほかの表の SL はその行の `lv`。
 *
 * @param record 保管所の記録
 * @returns スキル（作成画面の順）
 */
function skillsOf(record: CharasheetRecord): Ar2eSkill[] {
  return [
    // 種族スキルには Lv の列がない（作成画面に「★」と出るだけ）ため
    skillOf(singleRowOf(record, 'shuzoku_skill'), ''),
    skillOf(singleRowOf(record, 'm_cls_skill'), record.text('V_mcls_skill_lv')),
    ...record.rows('skill').map((row) => skillOf(row, row.text('lv'))),
    ...record.rows('ippanskill').map((row) => skillOf(row, row.text('lv'))),
  ];
}

/**
 * 1 行だけの表（`<頭>_<列>` の項目が、その行の値）を、行の記録にする。
 *
 * @param record 保管所の記録
 * @param prefix 表の項目名の頭
 * @returns 列の名前でその行の値を返す行の記録
 */
function singleRowOf(record: CharasheetRecord, prefix: string): SheetImportRecord {
  return { text: (column) => record.text(`${prefix}_${column}`) };
}

/**
 * スキルの表の 1 行を、スキルに読む。分類は空にする。
 *
 * @param row スキルの表の 1 行の記録
 * @param level その行の SL
 * @returns スキル
 */
function skillOf(row: SheetImportRecord, level: string): Ar2eSkill {
  return {
    name: row.text('name'),
    source: row.text('shozoku'),
    // キャラクター保管所には、分類の列がないため
    category: '',
    level,
    timing: row.text('timing'),
    check: row.text('hantei'),
    target: row.text('taisho'),
    range: row.text('range'),
    cost: row.text('cost'),
    requirement: row.text('page'),
    effect: row.text('memo'),
  };
}

/**
 * 所持品の表の 1 行を、所持品に読む。
 *
 * @param row 所持品の表の 1 行の記録
 * @returns 所持品
 */
function itemOf(row: SheetImportRecord): Ar2eItem {
  return { name: row.text('name'), weight: row.text('weight'), price: row.text('price'), notes: row.text('memo') };
}

/**
 * コネクションの表の 1 行を、コネクションに読む。備考は空にする。
 *
 * @param row コネクションの表の 1 行の記録
 * @returns コネクション
 */
function connectionOf(row: SheetImportRecord): Ar2eConnection {
  // キャラクター保管所には、コネクションの備考の列がないため
  return { name: row.text('name'), relation: row.text('kankei'), note: '' };
}

/**
 * プロフィールを読む。
 *
 * @param record 保管所の記録
 * @returns プロフィール
 */
function profileOf(record: CharasheetRecord): Ar2eProfile {
  return {
    // PL、称号クラス、所属ギルドは、キャラクター保管所に項目がないため空
    player: '',
    level: record.text('V_level'),
    race: raceOf(record),
    gender: record.text('sex'),
    age: record.text('age'),
    mainClass: record.text('main_class'),
    supportClass: record.text('support_class'),
    titleClass: '',
    guild: '',
    note: record.text('pc_making_memo'),
  };
}

/**
 * 能力値の欄の種族を読む。手書きの印（`shuzoku_manual_input`）が空でなければ手で書いた種族（`manual_shuzoku`）を読み、
 * 空なら選択の番号（`SL_shuzoku`）を種族の選択肢の表で名前にする。
 *
 * @param record 保管所の記録
 * @returns 種族。表にない番号なら空の文字
 */
function raceOf(record: CharasheetRecord): string {
  // 作成画面は、手書きの印で、選択と手書きのどちらの種族を見せるかを決めるため
  if (record.text('shuzoku_manual_input') !== '') return record.text('manual_shuzoku');
  return RACE_NAMES.get(record.text('SL_shuzoku')) ?? '';
}
