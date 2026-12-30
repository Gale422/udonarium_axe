/** キャラクター保管所の神我狩の架空のシート */
import { type SheetChange, type SheetData, sheetFrom, withTable } from '@axe/testing/sheet-import/sheet-changes';

/**
 * 架空のシートを作り、渡した関数で変える。項目の値は、取り違えに気付けるように、どれも違う値にする。
 * @param changes シートのデータを変える関数
 * @returns シートのデータ
 */
export function kamigakariCharasheet(...changes: SheetChange[]): SheetData {
  return sheetFrom(
    {
      game: 'kmgkr',
      data_id: 1234567,
      pc_name: '試しの神狩り',
      Level: '3',
      manual_shuzoku: '試しの種族',
      // 画面に出る選択の欄（SL_）は、読まないことが分かるように、読む欄と違う番号にする
      SL_shuzoku_type: '1',
      shuzoku_type_id: '3',
      main_class: '試しのメイン称号',
      SL_main_class_type: '0',
      main_class_type_id: '1',
      support_class: '試しのサブ称号',
      SL_sub_class_type: '2',
      sub_class_type_id: '1',
      omote_face: '試しの職業',
      shuzoku: '試しの組織',
      sex: '不明',
      age: '17',
      shutuji_name: '試しの経緯',
      kyougu_name: '右手の甲',
      shape_name: '太陽',
      unmei_name: '試しの目的',
      NK1: '11',
      NK2: '12',
      NK3: '13',
      NK4: '14',
      NK5: '15',
      NB1: '21',
      NB2: '22',
      NB3: '23',
      NB4: '24',
      NB5: '25',
      NP1: '31',
      NP2: '32',
      NP3: '33',
      NP4: '34',
      NP5: '35',
      NP6: '36',
      NP7: '37',
      NP8: '38',
      NP9: '39',
      kaihi: '41',
      def: '42',
      mdef: '43',
      act: '44',
      ido: '45',
      zenryoku_ido: '46',
      arms_total_hit: '47',
      arms_total_damage: '48',
      money: '200',
      pc_making_memo: '試しのメモ\r\n2 行目',
    },
    withTable(
      [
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
      ],
      [
        ['試しの刀', '1', '1', '1', '近接', '1体', '半減', '10', '7', '刀の備考'],
        // 作成画面で足しただけの行
        ['', '0', '0', '0', '', '', '', '8', '5', ''],
      ]
    ),
    withTable(
      [
        'skill_name',
        'skill_timing',
        'skill_range',
        'skill_taisho',
        'skill_cost',
        'skill_limit',
        'skill_memo',
        'skill_shozoku',
      ],
      [['試しの一撃', '攻撃', '武器', '単体', '偶', '1/T', '達成値に+2する。', 'メイン']]
    ),
    withTable(['item_name', 'item_num', 'item_memo'], [['試しの薬', '2', '薬の効果']]),
    withTable(['cone_name', 'cone_kankei'], [['試しの師匠', '師弟']]),
    ...changes
  );
}
