/**
 * 神我狩の攻撃の組み合わせ。
 *
 * 武器の表の行から、攻撃の武器（装備していて、カテゴリが攻撃に使うもの）を選び、能動判定の命中判定の行の並びと
 * ダメージの行の並びを決める。行ごとに、物理か魔法かと、読む値（攻撃の武器の行か、両手攻撃の値か）を持つ。
 * 行の文字と欄の名前は持たない。
 */
import { HeadingEntry } from '@axe/domain/character/import/axe-notation';
import {
  KAMIGAKARI_ATTACK_CATEGORIES,
  KAMIGAKARI_MAGIC_CATEGORY,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-catalog';
import {
  KamigakariDualAttack,
  KamigakariWeapon,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';

/** 攻撃の種類。物理か魔法か */
export type KamigakariAttackKind = 'physical' | 'magical';

/** 攻撃の武器 1 本の、能動判定の行。武器の表のセルを読む */
export interface KamigakariWeaponAttackLine {
  /** 攻撃の種類 */
  readonly kind: KamigakariAttackKind;
  /** 読む値。攻撃の武器の行 */
  readonly source: 'weapon';
  /** 攻撃の武器の、武器の表の行の見出しの名前 */
  readonly weapon: string;
}

/** 両手攻撃の、能動判定の行。両手攻撃の値を読む */
export interface KamigakariDualAttackLine {
  /** 攻撃の種類 */
  readonly kind: KamigakariAttackKind;
  /** 読む値。両手攻撃の値 */
  readonly source: 'dual';
  /** 両手攻撃の武器（最初と最後の攻撃の武器）の、武器の表の行の見出しの名前（表の順） */
  readonly weapons: readonly string[];
}

/** 能動判定の 1 行 */
export type KamigakariAttackLine = KamigakariWeaponAttackLine | KamigakariDualAttackLine;

/** 能動判定の、命中判定の行とダメージの行の並び */
export interface KamigakariAttackPlan {
  /** 命中判定の行。攻撃の武器の行を武器の表の順に並べ、両手攻撃の行を最後に置く */
  readonly accuracy: readonly KamigakariAttackLine[];
  /** ダメージの行。命中判定の行と同じ並べ方 */
  readonly damage: readonly KamigakariAttackLine[];
}

/**
 * 能動判定の行の並びを決める。
 *
 * 攻撃の武器ごとに、命中が空でなければ命中判定の行を、ダメージが空でなければダメージの行を作る。
 * 攻撃の武器が 2 本以上なら、両手攻撃の命中が数のときは命中判定の並びに、ダメージが数のときはダメージの並びに、
 * 最初と最後の攻撃の武器の両手攻撃の行を足す。攻撃の種類は、カテゴリが魔法なら魔法、それ以外は物理で、
 * 両手攻撃は、最初の攻撃の武器のカテゴリで決める。
 *
 * @param weaponRows 武器の表の行（表の順）
 * @param dualAttack 両手攻撃の、武器の合計の命中とダメージ
 * @returns 能動判定の行の並び
 */
export function planKamigakariAttacks(
  weaponRows: readonly HeadingEntry<KamigakariWeapon>[],
  dualAttack: KamigakariDualAttack
): KamigakariAttackPlan {
  const attackers = weaponRows.filter(({ value }) => isAttackWeapon(value));
  const weaponLines = (hasValue: (weapon: KamigakariWeapon) => boolean): KamigakariAttackLine[] =>
    attackers
      .filter(({ value }) => hasValue(value))
      .map(({ value, headingName }): KamigakariAttackLine => ({
        kind: kindOf(value),
        source: 'weapon',
        weapon: headingName,
      }));
  const dual: KamigakariAttackLine[] =
    attackers.length >= 2
      ? [
          {
            kind: kindOf(attackers[0].value),
            source: 'dual',
            weapons: [attackers[0].headingName, attackers[attackers.length - 1].headingName],
          },
        ]
      : [];
  return {
    accuracy: [...weaponLines((weapon) => weapon.accuracy !== ''), ...(dualAttack.accuracy === null ? [] : dual)],
    damage: [...weaponLines((weapon) => weapon.damage !== ''), ...(dualAttack.damage === null ? [] : dual)],
  };
}

/**
 * 武器が、攻撃の武器かを見る。
 *
 * @param weapon 武器
 * @returns 装備していて、カテゴリが攻撃に使うカテゴリなら true
 */
function isAttackWeapon(weapon: KamigakariWeapon): boolean {
  return weapon.equipped && weapon.category !== null && KAMIGAKARI_ATTACK_CATEGORIES.has(weapon.category);
}

/**
 * 武器の攻撃の種類を決める。
 *
 * @param weapon 武器
 * @returns カテゴリが魔法なら魔法、それ以外は物理
 */
function kindOf(weapon: KamigakariWeapon): KamigakariAttackKind {
  return weapon.category === KAMIGAKARI_MAGIC_CATEGORY ? 'magical' : 'physical';
}
