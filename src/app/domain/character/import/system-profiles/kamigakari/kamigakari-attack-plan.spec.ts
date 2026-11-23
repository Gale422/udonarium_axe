// 神我狩の攻撃の組み合わせの単体テスト。
// 武器の表の行から、能動判定の命中判定の行の並びとダメージの行の並びを決める処理を確かめる。
import { headingEntriesOf } from '@axe/domain/character/import/axe-notation';
import {
  KamigakariAttackLine,
  planKamigakariAttacks,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-attack-plan';
import { KamigakariArmsCategory } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-catalog';
import {
  KamigakariDualAttack,
  KamigakariWeapon,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';

/**
 * 架空の武器を作る。
 *
 * @param name 名前
 * @param values 変える値
 * @returns 武器（装備した肉弾/剣、命中 10、ダメージ 7）
 */
const weapon = (name: string, values: Partial<KamigakariWeapon> = {}): KamigakariWeapon => ({
  name,
  equipped: true,
  grip: '片手',
  category: '肉弾/剣',
  range: '',
  target: '',
  resist: '',
  accuracy: '10',
  damage: '7',
  notes: '',
  ...values,
});

/** 両手攻撃の値がない合計 */
const NO_DUAL: KamigakariDualAttack = { accuracy: null, damage: null };

/**
 * 武器の並びから、能動判定の行の並びを決める。
 *
 * @param weapons 武器（表の順）
 * @param dualAttack 両手攻撃の値
 * @returns 能動判定の行の並び
 */
const plan = (weapons: readonly KamigakariWeapon[], dualAttack: KamigakariDualAttack = NO_DUAL) =>
  planKamigakariAttacks(headingEntriesOf(weapons), dualAttack);

/**
 * 攻撃の武器 1 本の行を作る。
 *
 * @param name 武器の表の行の見出しの名前
 * @param kind 攻撃の種類
 * @returns 能動判定の行
 */
const weaponLine = (name: string, kind: 'physical' | 'magical' = 'physical'): KamigakariAttackLine => ({
  kind,
  source: 'weapon',
  weapon: name,
});

describe('神我狩の攻撃の武器（仕様書「神我狩の攻撃の武器」）', () => {
  const ATTACK_CATEGORIES: readonly KamigakariArmsCategory[] = [
    '肉弾/剣',
    '肉弾/槍',
    '肉弾/斧',
    '肉弾/槌',
    '射撃',
    '射撃/※',
    '魔法',
  ];

  it.each(ATTACK_CATEGORIES)('装備したカテゴリ %s の行は、攻撃の武器', (category) => {
    const { accuracy, damage } = plan([weapon('武器', { category })]);
    expect([accuracy.length, damage.length]).toEqual([1, 1]);
  });

  it.each([
    ['装備していない武器', { equipped: false }],
    ['盾', { category: '盾' as const }],
    ['カテゴリがなしの行', { category: null }],
  ])('%sは、攻撃の武器にしない', (_, values) => {
    expect(plan([weapon('行', values)])).toEqual({ accuracy: [], damage: [] });
  });

  it.each([
    ['魔法', 'magical'],
    ['射撃', 'physical'],
    ['肉弾/槌', 'physical'],
  ] as const)('カテゴリ %s の攻撃の種類は %s', (category, kind) => {
    expect(plan([weapon('武器', { category })]).accuracy).toEqual([weaponLine('武器', kind)]);
  });

  it.each([
    ['命中もダメージもある', {}, 1, 1],
    ['命中が空', { accuracy: '' }, 0, 1],
    ['ダメージが空', { damage: '' }, 1, 0],
  ])('%s武器は、命中判定の行 %i 本、ダメージの行 %i 本', (_, values, accuracyLines, damageLines) => {
    const { accuracy, damage } = plan([weapon('武器', values)]);
    expect([accuracy.length, damage.length]).toEqual([accuracyLines, damageLines]);
  });

  it('攻撃の武器の行は、表の順に並べ、武器の表の行の見出しの名前を持つ', () => {
    const { accuracy, damage } = plan([weapon('刀'), weapon('盾', { category: '盾' }), weapon('短刀')]);
    expect(accuracy).toEqual([weaponLine('刀'), weaponLine('短刀')]);
    expect(damage).toEqual(accuracy);
  });
});

describe('神我狩の両手攻撃の行（仕様書「神我狩の両手攻撃の行」）', () => {
  it('攻撃の武器が 2 本以上で、両手攻撃の命中とダメージが数なら、最初と最後の攻撃の武器を並べた行を、どちらの並びにも最後に足す', () => {
    const weapons = [
      weapon('刀'),
      weapon('杖', { equipped: false }),
      weapon('短刀'),
      weapon('槍', { category: '肉弾/槍' }),
    ];
    const { accuracy, damage } = plan(weapons, { accuracy: 12, damage: 9 });
    const dual: KamigakariAttackLine = { kind: 'physical', source: 'dual', weapons: ['刀', '槍'] };
    expect(accuracy).toEqual([weaponLine('刀'), weaponLine('短刀'), weaponLine('槍'), dual]);
    expect(damage).toEqual(accuracy);
  });

  it.each([
    ['命中だけが数', { accuracy: 12, damage: null }, 3, 2],
    ['ダメージだけが数', { accuracy: null, damage: 9 }, 2, 3],
  ])(
    '%sなら、数のほうの並びにだけ足す（命中判定の行 %i 本、ダメージの行 %i 本）',
    (_, dual, accuracyLines, damageLines) => {
      const { accuracy, damage } = plan([weapon('刀'), weapon('短刀')], dual);
      expect([accuracy.length, damage.length]).toEqual([accuracyLines, damageLines]);
    }
  );

  it.each([
    ['攻撃の武器が 1 本', [weapon('刀'), weapon('盾', { category: '盾' })], { accuracy: 10, damage: 7 }],
    ['攻撃の武器がない', [weapon('盾', { category: '盾' })], { accuracy: 10, damage: 7 }],
    ['両手攻撃の値がどちらもない', [weapon('刀'), weapon('短刀')], NO_DUAL],
  ])('%sなら、足さない', (_, weapons, dual) => {
    const { accuracy, damage } = plan(weapons, dual);
    expect([...accuracy, ...damage].filter((line) => line.source === 'dual')).toEqual([]);
  });

  it.each([
    ['魔法', '肉弾/剣', 'magical'],
    ['肉弾/剣', '魔法', 'physical'],
  ] as const)('攻撃の種類は、最初の攻撃の武器のカテゴリで決める（%s、%s の順なら %s）', (first, second, kind) => {
    const weapons = [weapon('1 本目', { category: first }), weapon('2 本目', { category: second })];
    expect(plan(weapons, { accuracy: 8, damage: 6 }).accuracy.at(-1)?.kind).toBe(kind);
  });
});
