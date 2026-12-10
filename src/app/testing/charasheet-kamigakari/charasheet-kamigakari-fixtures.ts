/**
 * キャラクター保管所の神我狩の架空のシート。
 *
 * キャラクター保管所が出す神我狩のデータと同じ形（値はシートの番号のほかは文字、表は列ごとの配列で、作成画面で足しただけの
 * 名前の空の行も残る、改行は CRLF）の、架空のキャラクターの土台。本物のキャラクターのデータは使わない。
 * テストは、土台にシートを変える道具をかけて、書き方の組み合わせや境目の値を作る。
 * 架空のシートを、キャラクター保管所の神我狩の読み手で神我狩のキャラクターに読む部品も置く。
 */
import { CharasheetRecord } from '@axe/domain/character/import/charasheet-record';
import { readCharasheetKamigakariCharacter } from '@axe/domain/character/import/system-profiles/charasheet-kamigakari/charasheet-kamigakari-reader';
import { KamigakariCharacter } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import { SheetChange, SheetData, sheetFrom, withTable } from '@axe/testing/sheet-import/sheet-changes';

/** 武器と盾の表の列 */
export const ARMS_TABLE_COLUMNS = [
  'arms_name',
  'arms_is_equip',
  'arms_yoho',
  'arms_cate',
  'arms_range',
  'arms_target',
  'arms_resist',
  'arms_hit',
  'arms_damage',
  'arms_memo',
] as const;

/** 特性とタレントの表の列 */
export const SKILL_TABLE_COLUMNS = [
  'skill_name',
  'skill_timing',
  'skill_range',
  'skill_taisho',
  'skill_cost',
  'skill_limit',
  'skill_memo',
  'skill_shozoku',
] as const;

/** 所持品の表の列 */
export const ITEM_TABLE_COLUMNS = ['item_name', 'item_num', 'item_memo'] as const;

/** コネクションの表の列 */
export const CONNECTION_TABLE_COLUMNS = ['cone_name', 'cone_kankei'] as const;

/**
 * 架空の武器と盾。装備した肉弾/剣の 2 本（両手攻撃の合計がある）、装備していない魔法の武器と盾、
 * 装備の印もカテゴリもない、後から着けた効果の行、作成画面で足しただけの名前の空の行
 */
export const BASE_ARMS: readonly (readonly string[])[] = [
  ['試しの刀', '1', '0', '1', '近接', '1体', '', '10', '7', ''],
  ['試しの短刀', '1', '0', '1', '近接', '1体', '', '9', '6', '投げられる'],
  ['試しの杖', '0', '1', '7', '6マス', '1体', '消滅', '6', '5', ''],
  ['試しの盾', '0', '0', '8', '', '', '', '', '', ''],
  ['合成：試しの牙', '0', '', '', '', '', '', '8', '5', 'その[武器]の[物D]を+2する'],
  ['', '0', '0', '0', '', '', '', '8', '5', ''],
];

/** 架空の特性とタレント。名前の空の、効果の続きだけの行も置く */
const BASE_SKILLS: readonly (readonly string[])[] = [
  ['試しの一撃', '攻撃', '武器', '武器', '偶', '1/T', '命中判定の達成値に+2する。', 'メイン'],
  ['試しの守り', '常時', '使用者', '使用者', 'なし', '', '[装甲]に+1する。', 'サブ'],
  ['', '', '', '', '', '', '（効果の続き）', ''],
];

/**
 * 架空のキャラクター保管所の神我狩のシートの土台を作る。呼ぶたびに新しいデータを返す。
 *
 * @returns シートのデータ
 */
export function baseKamigakariCharasheet(): SheetData {
  return sheetFrom(
    {
      game: 'kmgkr',
      data_id: 1234567,
      data_title: '試しの題名',
      pc_name: '試しの神狩り',
      Level: '3',
      manual_shuzoku: '人間',
      SL_shuzoku: '5',
      shuzoku_id: '5',
      SL_shuzoku_type: '1',
      shuzoku_type_id: '1',
      main_class: 'アークスレイヤー',
      SL_main_class_type: '0',
      main_class_type_id: '0',
      support_class: 'ダークハンター',
      SL_sub_class_type: '2',
      sub_class_type_id: '2',
      omote_face: '一般学生',
      shuzoku: '退魔師協会',
      sex: '',
      age: '17',
      shutuji_name: '生来から得た',
      kyougu_name: '右手の甲',
      shape_name: '太陽',
      unmei_name: '世界を救うため',
      NK1: '9',
      NK2: '7',
      NK3: '5',
      NK4: '6',
      NK5: '5',
      NB1: '10',
      NB2: '8',
      NB3: '5',
      NB4: '7',
      NB5: '5',
      NP1: '9',
      NP2: '7',
      NP3: '5',
      NP4: '6',
      NP5: '5',
      NP6: '5',
      NP7: '3',
      NP8: '12',
      NP9: '30',
      kaihi: '8',
      def: '4',
      mdef: '2',
      act: '13',
      ido: '6',
      zenryoku_ido: '18',
      arms_total_hit: '10',
      arms_total_damage: '8',
      money: '200',
      pc_making_memo: '試しのメモ\r\n2 行目',
      '': '',
    },
    withTable(ARMS_TABLE_COLUMNS, BASE_ARMS),
    withTable(SKILL_TABLE_COLUMNS, BASE_SKILLS),
    withTable(ITEM_TABLE_COLUMNS, [
      ['アムリタ', '2', '生命力を回復する。'],
      ['', '1', ''],
    ]),
    withTable(CONNECTION_TABLE_COLUMNS, [
      ['試しの師匠', '師弟'],
      ['', ''],
    ])
  );
}

/**
 * 架空のシートの土台に、シートを変える道具を順にかける。
 *
 * @param changes シートを変える道具（かける順）
 * @returns シートのデータ
 */
export function kamigakariCharasheet(...changes: SheetChange[]): SheetData {
  return sheetFrom(baseKamigakariCharasheet(), ...changes);
}

/**
 * キャラクター保管所のデータを、キャラクター保管所の神我狩の読み手で、神我狩のキャラクターに読む。
 *
 * @param sheet キャラクター保管所のデータ
 * @returns 神我狩のキャラクター
 */
export function charasheetKamigakariCharacterOf(sheet: SheetData): KamigakariCharacter {
  return readCharasheetKamigakariCharacter(new CharasheetRecord(sheet));
}
