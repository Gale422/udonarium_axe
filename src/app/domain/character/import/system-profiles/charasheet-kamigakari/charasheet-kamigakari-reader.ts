/** 保管所の神我狩のシートの読み取り */
import type { CharasheetRecord } from '@axe/domain/character/import/charasheet-record';
import type { KamigakariCharacter } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';

/** 種族の型の、番号の順の言葉 */
const SPECIES_TYPES = ['', '戦士', '汎用', '魔法'];

/** メイン称号のタイプの、番号の順の言葉 */
const MAIN_TITLE_TYPES = ['A', 'B'];

/** サブ称号のタイプの、番号の順の言葉。メイン称号と違い、番号は 1 から始まる */
const SUB_TITLE_TYPES = ['', 'A', 'B'];

/** 武器の用法の、番号の順の言葉 */
const GRIPS = ['片手', '両手'];

/** 武器のカテゴリの、番号の順の言葉 */
const CATEGORIES = ['', '肉弾/剣', '肉弾/槍', '肉弾/斧', '肉弾/槌', '射撃', '射撃/※', '魔法', '盾'];

/**
 * 保管所のシートのデータから、神我狩のキャラクターを読み取る。
 * @param record 保管所のシートのデータ
 * @returns 神我狩のキャラクター
 */
export function readCharasheetKamigakariCharacter(record: CharasheetRecord): KamigakariCharacter {
  const checkOf = (item: string) => ({ dice: '', value: record.text(item) });
  const abilityOf = (number: number) => ({ base: record.text(`NK${number}`), ...checkOf(`NB${number}`) });
  return {
    life: record.text('NP9'),
    initiative: record.text('act'),
    movement: record.text('ido'),
    fullMovement: record.text('zenryoku_ido'),
    armor: record.text('def'),
    barrier: record.text('mdef'),
    abilities: {
      体力: abilityOf(1),
      敏捷: abilityOf(2),
      知性: abilityOf(3),
      精神: abilityOf(4),
      幸運: abilityOf(5),
    },
    battleChecks: {
      命中: checkOf('NP1'),
      回避: checkOf('kaihi'),
      発動: checkOf('NP3'),
      抵抗: checkOf('NP4'),
      看破: checkOf('NP5'),
    },
    physicalDamage: record.text('NP6'),
    magicalDamage: record.text('NP7'),
    dualAttack: { accuracy: record.text('arms_total_hit'), damage: record.text('arms_total_damage') },
    weapons: record.rows('arms').map((row) => ({
      name: row.text('name'),
      equipped: row.text('is_equip') === '1',
      grip: wordOf(GRIPS, row.text('yoho')),
      category: wordOf(CATEGORIES, row.text('cate')),
      range: row.text('range'),
      target: row.text('target'),
      resist: row.text('resist'),
      accuracy: row.text('hit'),
      damage: row.text('damage'),
      notes: row.text('memo'),
    })),
    talents: record.rows('skill').map((row) => ({
      name: row.text('name'),
      timing: row.text('timing'),
      range: row.text('range'),
      target: row.text('taisho'),
      cost: row.text('cost'),
      limit: row.text('limit'),
      effect: row.text('memo'),
      source: row.text('shozoku'),
    })),
    items: record.rows('item').map((row) => ({
      name: row.text('name'),
      count: row.text('num'),
      notes: row.text('memo'),
    })),
    connections: record.rows('cone').map((row) => ({
      name: row.text('name'),
      relation: row.text('kankei'),
      countsAsEmotion: true,
    })),
    profile: {
      level: record.text('Level'),
      species: record.text('manual_shuzoku'),
      speciesType: wordOf(SPECIES_TYPES, record.text('shuzoku_type_id')),
      mainTitle: record.text('main_class'),
      mainTitleType: wordOf(MAIN_TITLE_TYPES, record.text('main_class_type_id')),
      subTitle: record.text('support_class'),
      subTitleType: wordOf(SUB_TITLE_TYPES, record.text('sub_class_type_id')),
      surfaceJob: record.text('omote_face'),
      organization: record.text('shuzoku'),
      sex: record.text('sex'),
      age: record.text('age'),
      origin: record.text('shutuji_name'),
      markPosition: record.text('kyougu_name'),
      markShape: record.text('shape_name'),
      purpose: record.text('unmei_name'),
      money: record.text('money'),
      memo: record.text('pc_making_memo'),
      sheetUrl: record.sheetUrl(),
    },
  };
}

/**
 * 選択の欄の番号を言葉に戻す。
 * @param words 番号の順の言葉
 * @param number 選択の欄の番号
 * @returns 言葉。言葉のない番号は空の文字
 */
function wordOf(words: readonly string[], number: string): string {
  return words.find((_, index) => String(index) === number) ?? '';
}
