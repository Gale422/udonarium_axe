/** キャラクター保管所のデータからの、アリアンロッド2E のキャラクターの読み取り。サイトにない項目は空の文字にする */
import type { CharasheetRecord } from '@axe/domain/character/import/charasheet-record';
import { isDecimalNumber } from '@axe/domain/character/import/decimal-number';
import { recordByKeys } from '@axe/domain/character/import/record-by-keys';
import type { SheetImportRecord } from '@axe/domain/character/import/sheet-import-site-record';
import {
  AR2E_ABILITIES,
  type Ar2eCharacter,
  type Ar2eSkill,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';

/** 装備の表の、右手、左手、頭、胴、補助、装身具、スキル、他の行の、項目の名前の頭 */
const EQUIPMENT_ROWS = ['BIR', 'BIL', 'BIH', 'BIB', 'BIS', 'BIA', 'BSK', 'BOT'];

/** 種族の選択の番号と名前 */
const RACES: ReadonlyMap<string, string> = new Map([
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

/**
 * キャラクター保管所のデータから、アリアンロッド2E のキャラクターを読み取る。
 * @param record キャラクター保管所のシートのデータ
 * @returns アリアンロッド2E のキャラクター
 */
export function readCharasheetAr2eCharacter(record: CharasheetRecord): Ar2eCharacter {
  const text = (item: string) => record.text(item);
  const abilityOf = (number: number) => ({ base: text(`NK${number}`), bonus: text(`NP${number}`) });
  const checkOf = (diceItem: string, modifierItem: string) => ({ dice: text(diceItem), modifier: text(modifierItem) });
  const handOf = (symbol: string) => ({
    name: text(`I${symbol}_name`),
    type: text(`I${symbol}_type`),
    attack: text(`BI${symbol}2`),
  });
  const clValuesOf = (column: string, exceptRow?: string) =>
    EQUIPMENT_ROWS.filter((row) => row !== exceptRow)
      .map((row) => text(`${row}${column}`))
      .filter((value) => value.includes('CL'));
  return {
    resources: { hp: text('NP8'), mp: text('NP9'), fate: text('V_fate'), fateLimit: '' },
    abilities: {
      筋力: abilityOf(1),
      器用: abilityOf(2),
      敏捷: abilityOf(3),
      知力: abilityOf(4),
      感知: abilityOf(5),
      精神: abilityOf(6),
      幸運: abilityOf(7),
    },
    abilityChecks: recordByKeys(AR2E_ABILITIES, () => ({ dice: '', modifier: '' })),
    specialChecks: {
      トラップ探知: checkOf('dice_wanatanti', 'THG1'),
      トラップ解除: checkOf('dice_wanakaijo', 'THG2'),
      危険感知: checkOf('dice_kanti', 'THG3'),
      エネミー識別: checkOf('dice_sikibetu', 'THG4'),
      アイテム鑑定: checkOf('dice_kantei', 'THG5'),
      魔術判定: checkOf('dice_majutu', 'THG6'),
      呪歌判定: checkOf('dice_juka', 'THG7'),
      錬金術判定: checkOf('dice_renkin', 'THG8'),
    },
    battle: {
      accuracy: { dice: text('dice_meichu'), total: text('BSUM1T'), right: text('BSUM1R'), left: text('BSUM1L') },
      attack: { dice: text('dice_attack'), total: text('BSUM2T'), right: text('BSUM2R'), left: text('BSUM2L') },
      evasion: { dice: text('dice_kaihi'), modifier: text('BSUM3') },
      physicalDefense: text('BSUM4'),
      magicalDefense: text('BSUM5'),
      initiative: text('BSUM6'),
      movement: text('BSUM7'),
    },
    hands: { 右手: handOf('R'), 左手: handOf('L') },
    handedness: isDecimalNumber(text('BSUM1T')) ? '全部表示' : '合計しない',
    clValues: {
      攻撃力: clValuesOf('2'),
      右手攻撃力: clValuesOf('2', 'BIL'),
      左手攻撃力: clValuesOf('2', 'BIR'),
      物理防御力: clValuesOf('4'),
      魔法防御力: clValuesOf('5'),
    },
    skills: skillsOf(record),
    belongings: {
      money: text('money'),
      content: '',
      items: record.rows('item').map((row) => ({
        name: row.text('name'),
        weight: row.text('weight'),
        price: row.text('price'),
        notes: row.text('memo'),
      })),
    },
    geises: [],
    connections: record.rows('cone').map((row) => ({ name: row.text('name'), relation: row.text('kankei'), note: '' })),
    profile: {
      player: '',
      level: text('V_level'),
      race: text('shuzoku_manual_input') === '' ? (RACES.get(text('SL_shuzoku')) ?? '') : text('manual_shuzoku'),
      gender: text('sex'),
      age: text('age'),
      mainClass: text('main_class'),
      supportClass: text('support_class'),
      titleClass: '',
      guild: '',
      note: text('pc_making_memo'),
    },
    sheetUrl: record.sheetUrl(),
  };
}

/**
 * 種族スキルと、最初のメインクラスのスキルと、スキルと一般スキルの表を、作成画面の順につなぐ。
 * @param record キャラクター保管所のシートのデータ
 * @returns 作成画面の順のスキル
 */
function skillsOf(record: CharasheetRecord): Ar2eSkill[] {
  const singleRowOf = (table: string): SheetImportRecord => ({ text: (column) => record.text(`${table}_${column}`) });
  return [
    skillOf(singleRowOf('shuzoku_skill'), ''),
    skillOf(singleRowOf('m_cls_skill'), record.text('V_mcls_skill_lv')),
    ...[...record.rows('skill'), ...record.rows('ippanskill')].map((row) => skillOf(row, row.text('lv'))),
  ];
}

/**
 * スキルの表の行を読み取る。
 * @param row スキルの表の行
 * @param level スキルレベル
 * @returns スキル
 */
function skillOf(row: SheetImportRecord, level: string): Ar2eSkill {
  return {
    name: row.text('name'),
    source: row.text('shozoku'),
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
