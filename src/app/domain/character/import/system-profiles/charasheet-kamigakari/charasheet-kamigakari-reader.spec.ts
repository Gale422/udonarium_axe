import { CharasheetRecord } from '@axe/domain/character/import/charasheet-record';
import { readCharasheetKamigakariCharacter } from '@axe/domain/character/import/system-profiles/charasheet-kamigakari/charasheet-kamigakari-reader';
import type { KamigakariCharacter } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import { kamigakariCharasheet } from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';
import { type SheetData, withValues } from '@axe/testing/sheet-import/sheet-changes';

/**
 * 架空のシートの値を置き換えて読み取る。
 * @param values 置き換える項目の値
 * @returns 神我狩のキャラクター
 */
const readWith = (values: SheetData = {}): KamigakariCharacter =>
  readCharasheetKamigakariCharacter(new CharasheetRecord(kamigakariCharasheet(withValues(values))));

describe('保管所の神我狩のシートの読み取り（神我狩の仕様書「キャラクターシートのゲームデータ」）', () => {
  it('シートの値を全部読む。判定のダイス数は空で、コネクションはどれも感情に数え、表は名前の空の行も読む', () => {
    expect(readWith()).toEqual({
      life: '39',
      initiative: '44',
      movement: '45',
      fullMovement: '46',
      armor: '42',
      barrier: '43',
      abilities: {
        体力: { base: '11', dice: '', value: '21' },
        敏捷: { base: '12', dice: '', value: '22' },
        知性: { base: '13', dice: '', value: '23' },
        精神: { base: '14', dice: '', value: '24' },
        幸運: { base: '15', dice: '', value: '25' },
      },
      battleChecks: {
        命中: { dice: '', value: '31' },
        回避: { dice: '', value: '41' },
        発動: { dice: '', value: '33' },
        抵抗: { dice: '', value: '34' },
        看破: { dice: '', value: '35' },
      },
      physicalDamage: '36',
      magicalDamage: '37',
      dualAttack: { accuracy: '47', damage: '48' },
      weapons: [
        {
          name: '試しの刀',
          equipped: true,
          grip: '両手',
          category: '肉弾/剣',
          range: '近接',
          target: '1体',
          resist: '半減',
          accuracy: '10',
          damage: '7',
          notes: '刀の備考',
        },
        {
          name: '',
          equipped: false,
          grip: '片手',
          category: '',
          range: '',
          target: '',
          resist: '',
          accuracy: '8',
          damage: '5',
          notes: '',
        },
      ],
      talents: [
        {
          name: '試しの一撃',
          timing: '攻撃',
          range: '武器',
          target: '単体',
          cost: '偶',
          limit: '1/T',
          effect: '達成値に+2する。',
          source: 'メイン',
        },
      ],
      items: [{ name: '試しの薬', count: '2', notes: '薬の効果' }],
      connections: [{ name: '試しの師匠', relation: '師弟', countsAsEmotion: true }],
      profile: {
        level: '3',
        species: '試しの種族',
        speciesType: '魔法',
        mainTitle: '試しのメイン称号',
        mainTitleType: 'B',
        subTitle: '試しのサブ称号',
        subTitleType: 'A',
        surfaceJob: '試しの職業',
        organization: '試しの組織',
        sex: '不明',
        age: '17',
        origin: '試しの経緯',
        markPosition: '右手の甲',
        markShape: '太陽',
        purpose: '試しの目的',
        money: '200',
        memo: '試しのメモ\r\n2 行目',
        sheetUrl: 'https://charasheet.vampire-blood.net/1234567',
      },
    });
  });
});

describe('武器の選択の欄の番号（神我狩の仕様書「武器のセクション」）', () => {
  it.each([
    ['0', '片手'],
    ['1', '両手'],
    ['2', ''],
  ])('用法の番号 %s は「%s」', (number, word) => {
    expect(readWith({ arms_yoho: [number] }).weapons[0].grip).toBe(word);
  });

  it.each([
    ['0', ''],
    ['1', '肉弾/剣'],
    ['2', '肉弾/槍'],
    ['3', '肉弾/斧'],
    ['4', '肉弾/槌'],
    ['5', '射撃'],
    ['6', '射撃/※'],
    ['7', '魔法'],
    ['8', '盾'],
    ['9', ''],
  ])('カテゴリの番号 %s は「%s」', (number, word) => {
    expect(readWith({ arms_cate: [number] }).weapons[0].category).toBe(word);
  });
});

describe('種族と称号の選択の欄の番号（神我狩の仕様書「プロフィールのセクション」）', () => {
  it.each([
    ['0', ''],
    ['1', '戦士'],
    ['2', '汎用'],
    ['3', '魔法'],
    ['4', ''],
  ])('種族の型の番号 %s は「%s」', (number, word) => {
    expect(readWith({ shuzoku_type_id: number }).profile.speciesType).toBe(word);
  });

  it.each([
    ['0', 'A', ''],
    ['1', 'B', 'A'],
    ['2', '', 'B'],
    ['3', '', ''],
    ['', '', ''],
  ])('タイプの番号「%s」は、メイン称号では「%s」、サブ称号では「%s」', (number, mainWord, subWord) => {
    const { profile } = readWith({ main_class_type_id: number, sub_class_type_id: number });
    expect([profile.mainTitleType, profile.subTitleType]).toEqual([mainWord, subWord]);
  });
});
