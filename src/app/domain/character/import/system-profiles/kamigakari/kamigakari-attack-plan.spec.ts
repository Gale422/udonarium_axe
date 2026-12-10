// 神我狩の攻撃の武器の単体テスト。
// ゲームデータの武器のグループから、装備が「○」でカテゴリが空でも「盾」でもないグループを攻撃の武器として選び、
// カテゴリから攻撃の種類を決める処理と、攻撃の種類ごとの判定の名前とダメージの名前を確かめる。
// ゲームデータは、キャラクターを通さずに型どおりに作る。
import type { PieceField, PieceGroup, PieceSection } from '@axe/domain/character/import/sheet-import-piece-contents';
import {
  KAMIGAKARI_ATTACK_NAMES,
  type KamigakariAttackWeapon,
  kamigakariAttackWeaponsOf,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-attack-plan';

/** 武器のグループの項目の値。書かない値は攻撃の武器になる値 */
interface WeaponValues {
  /** 装備 */
  readonly equipped?: string;
  readonly category?: string;
  /** 命中値 */
  readonly accuracy?: string;
  /** ダメージ値 */
  readonly damage?: string;
}

/** 攻撃の武器の、判定の名前とダメージの名前 */
interface AttackNames {
  readonly check: string;
  readonly damage: string;
}

/** 攻撃の武器の組。名前と、期待値と、攻撃の武器を選ぶ関数へ渡す引数の並び */
interface AttackWeaponCase {
  readonly name: string;
  readonly expected: KamigakariAttackWeapon[];
  readonly params: [PieceSection[]];
}

/**
 * テキストの項目を作る。
 *
 * @param name 項目の名前
 * @param value 値
 * @param initial 初期値
 * @returns テキストの項目
 */
const textField = (name: string, value: string, initial = ''): PieceField => ({
  kind: 'text',
  name,
  settings: {},
  initial,
  value,
});

/**
 * ゲームデータの武器のグループを、キャラクターを通さずに型どおりに作る。
 * 項目は仕様書の武器のセクションの 9 つで、仕様書の順と種別と初期値。
 *
 * @param name グループの名前
 * @param values 項目の値。書かない値は、装備が「○」、カテゴリが「肉弾/剣」、命中値が「10」、ダメージ値が「7」
 * @returns 武器のグループ
 */
const weaponGroup = (name: string, values: WeaponValues = {}): PieceGroup => ({
  name,
  fields: [
    textField('装備', values.equipped ?? '○'),
    textField('用法', '片手', '片手'),
    textField('カテゴリ', values.category ?? '肉弾/剣'),
    textField('距離', '近接'),
    textField('対象', '1体'),
    textField('抵抗時', ''),
    textField('命中値', values.accuracy ?? '10'),
    textField('ダメージ値', values.damage ?? '7'),
    textField('備考', ''),
  ],
});

/**
 * 武器のグループを武器のセクションに置いたゲームデータを作る。
 *
 * @param groups 武器のグループ（武器のセクションの順）
 * @returns ゲームデータ
 */
const weaponDataOf = (groups: readonly PieceGroup[]): PieceSection[] => [
  { name: '武器', settings: { table: true }, groups },
];

/** 装備した肉弾/剣の武器のグループ */
const SWORD = weaponGroup('試しの剣');

/** 装備した盾のグループ */
const SHIELD = weaponGroup('試しの盾', { category: '盾', accuracy: '', damage: '' });

/** 装備した魔法の武器のグループ */
const STAFF = weaponGroup('試しの杖', { category: '魔法', accuracy: '6', damage: '5' });

describe('攻撃の武器ごとの行（神我狩の仕様書「攻撃の武器ごとの行」「能動判定の見出し」）', () => {
  /** 仕様書の表の、カテゴリが魔法のほかの攻撃の武器の判定の名前とダメージの名前 */
  const PHYSICAL_NAMES: AttackNames = { check: '命中判定', damage: '物理ダメージ' };

  /** 仕様書の表の、カテゴリが魔法の攻撃の武器の判定の名前とダメージの名前 */
  const MAGICAL_NAMES: AttackNames = { check: '発動判定', damage: '魔法ダメージ' };

  /**
   * 仕様書の武器のカテゴリの言葉のうち、エラーケースで当てる盾のほかの 7 つと、そのカテゴリの攻撃の武器の
   * 判定の名前とダメージの名前（仕様書の順）
   */
  const CATEGORY_CASES: { readonly expected: AttackNames[]; readonly params: [string] }[] = [
    { expected: [PHYSICAL_NAMES], params: ['肉弾/剣'] },
    { expected: [PHYSICAL_NAMES], params: ['肉弾/槍'] },
    { expected: [PHYSICAL_NAMES], params: ['肉弾/斧'] },
    { expected: [PHYSICAL_NAMES], params: ['肉弾/槌'] },
    { expected: [PHYSICAL_NAMES], params: ['射撃'] },
    { expected: [PHYSICAL_NAMES], params: ['射撃/※'] },
    { expected: [MAGICAL_NAMES], params: ['魔法'] },
  ];

  /**
   * 装備が「○」の武器 1 つのゲームデータから攻撃の武器を選び、攻撃の武器ごとの判定の名前とダメージの名前を取り出す。
   *
   * @param category 武器のカテゴリの項目の値
   * @returns 攻撃の武器ごとの判定の名前とダメージの名前（武器のセクションの順）
   */
  const attackNamesOf = (category: string): AttackNames[] => {
    const weapons = kamigakariAttackWeaponsOf(weaponDataOf([weaponGroup('a', { category })]));
    return weapons.map((weapon) => KAMIGAKARI_ATTACK_NAMES[weapon.kind]);
  };

  it('当てるカテゴリは、仕様書の武器のカテゴリの 8 つの言葉のうち、エラーケースで当てる盾のほかの 7 つ', () => {
    expect(CATEGORY_CASES).toHaveLength(7);
  });

  it.each(CATEGORY_CASES)(
    '装備が「○」でカテゴリが $params の武器のグループは攻撃の武器で、判定の名前とダメージの名前は仕様書の表のとおり（代表的な値）',
    ({ expected, params }) => {
      const actual = attackNamesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<AttackWeaponCase>([
    {
      name: '装備した肉弾/剣の武器と盾と魔法の武器のグループの順のゲームデータ',
      expected: [
        { group: SWORD, kind: 'physical' },
        { group: STAFF, kind: 'magical' },
      ],
      params: [weaponDataOf([SWORD, SHIELD, STAFF])],
    },
  ])(
    '$name の攻撃の武器は、装備が「○」でカテゴリが空でも「盾」でもないグループを武器のセクションの順に並べたもの（代表的な値）',
    ({ expected, params }) => {
      const actual = kamigakariAttackWeaponsOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<AttackWeaponCase>([
    {
      name: '命中値とダメージ値が空の文字でも、装備が「○」でカテゴリが肉弾/剣のグループは、物理の攻撃の武器',
      expected: [{ group: weaponGroup('a', { accuracy: '', damage: '' }), kind: 'physical' }],
      params: [weaponDataOf([weaponGroup('a', { accuracy: '', damage: '' })])],
    },
    {
      name: 'カテゴリが空白だけでも空の文字でないので、装備が「○」のグループは、物理の攻撃の武器',
      expected: [{ group: weaponGroup('a', { category: ' ' }), kind: 'physical' }],
      params: [weaponDataOf([weaponGroup('a', { category: ' ' })])],
    },
  ])('$name（間違えやすいケース）', ({ expected, params }) => {
    const actual = kamigakariAttackWeaponsOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<AttackWeaponCase>([
    // 「装備が ○」を破る
    {
      name: '装備が空の文字のグループ',
      expected: [],
      params: [weaponDataOf([weaponGroup('a', { equipped: '' })])],
    },
    // 「カテゴリが空でない」を破る
    {
      name: 'カテゴリが空の文字のグループ',
      expected: [],
      params: [weaponDataOf([weaponGroup('a', { category: '' })])],
    },
    // 「カテゴリが盾でない」を破る
    {
      name: 'カテゴリが盾のグループ',
      expected: [],
      params: [weaponDataOf([SHIELD])],
    },
    // 「武器のセクションのグループ」を破る
    {
      name: '所持品のセクションだけにあるグループ',
      expected: [],
      params: [[{ name: '所持品', groups: [SWORD] }]],
    },
    // 「武器のセクションがある」を破る
    {
      name: 'セクションのないゲームデータ',
      expected: [],
      params: [[]],
    },
  ])('定義の外の $name からは攻撃の武器を選ばない（エラーケース）', ({ expected, params }) => {
    const actual = kamigakariAttackWeaponsOf(...params);
    expect(actual).toEqual(expected);
  });
});
