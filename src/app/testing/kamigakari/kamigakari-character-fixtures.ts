/** 神我狩の架空のキャラクター */
import type {
  KamigakariCharacter,
  KamigakariTalent,
  KamigakariWeapon,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';

/**
 * 装備した肉弾/剣の武器を作り、渡した値を上書きする。
 * @param changes 上書きする値
 * @returns 武器
 */
export function kamigakariWeapon(changes: Partial<KamigakariWeapon> = {}): KamigakariWeapon {
  return {
    name: '試しの刀',
    equipped: true,
    grip: '両手',
    category: '肉弾/剣',
    range: '近接',
    target: '1体',
    resist: '半減',
    accuracy: '24',
    damage: '25',
    notes: '刀の備考',
    ...changes,
  };
}

/**
 * タイミングが攻撃の特性とタレントを作り、渡した値を上書きする。
 * @param changes 上書きする値
 * @returns 特性かタレント
 */
export function kamigakariTalent(changes: Partial<KamigakariTalent> = {}): KamigakariTalent {
  return {
    name: '試しの一撃',
    timing: '攻撃',
    range: '武器',
    target: '単体',
    cost: '偶',
    limit: '1/T',
    effect: '達成値に+2する。',
    source: 'メイン',
    ...changes,
  };
}

/**
 * 架空のキャラクターを作り、渡した値を上書きする。体力と命中には、判定のダイス数がない。
 * @param changes 上書きする値
 * @returns 神我狩のキャラクター
 */
export function kamigakariCharacter(changes: Partial<KamigakariCharacter> = {}): KamigakariCharacter {
  return {
    life: '30',
    initiative: '13',
    movement: '6',
    fullMovement: '18',
    armor: '4',
    barrier: '2',
    abilities: {
      体力: { base: '9', dice: '', value: '10' },
      敏捷: { base: '7', dice: '3', value: '8' },
      知性: { base: '5', dice: '2', value: '-4' },
      精神: { base: '6', dice: '2', value: '11' },
      幸運: { base: '3', dice: '2', value: '12' },
    },
    battleChecks: {
      命中: { dice: '', value: '14' },
      回避: { dice: '2', value: '15' },
      発動: { dice: '4', value: '16' },
      抵抗: { dice: '2', value: '17' },
      看破: { dice: '2', value: '19' },
    },
    physicalDamage: '20',
    magicalDamage: '21',
    dualAttack: { accuracy: '22', damage: '23' },
    weapons: [
      kamigakariWeapon({ name: '試しの刀/改' }),
      kamigakariWeapon({ name: '試しの杖', category: '魔法', accuracy: '26', damage: '27' }),
    ],
    talents: [kamigakariTalent(), kamigakariTalent({ name: '試しの守り/改', timing: '常時' })],
    items: [{ name: '試しの薬', count: '2', notes: '薬の効果' }],
    connections: [
      { name: '試しの師匠', relation: '師弟', countsAsEmotion: true },
      { name: '試しの友', relation: '同居人', countsAsEmotion: false },
    ],
    profile: {
      level: '3',
      species: '試しの種族',
      speciesType: '戦士',
      mainTitle: '試しのメイン称号',
      mainTitleType: 'A',
      subTitle: '試しのサブ称号',
      subTitleType: 'B',
      surfaceJob: '試しの職業',
      organization: '試しの組織',
      sex: '不明',
      age: '17',
      origin: '試しの経緯',
      markPosition: '右手の甲',
      markShape: '太陽',
      purpose: '試しの目的',
      money: '200',
      memo: '試しのメモ',
      sheetUrl: 'https://example.invalid/sheet',
    },
    ...changes,
  };
}
