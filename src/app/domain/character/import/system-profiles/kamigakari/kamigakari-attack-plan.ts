/**
 * 神我狩の攻撃の武器。
 *
 * ゲームデータの武器のグループのうち、装備が「○」で、カテゴリが空でも「盾」でもないグループを、
 * 武器のセクションの順に攻撃の武器として選び、カテゴリから攻撃の種類を決める。攻撃の種類ごとの判定の名前と
 * ダメージの名前を持つ。行の文字は持たない。
 */
import {
  fieldValueOf,
  type PieceGroup,
  type PieceSection,
} from '@axe/domain/character/import/sheet-import-piece-contents';
import {
  KAMIGAKARI_EQUIPPED_MARK,
  KAMIGAKARI_MAGIC_CATEGORY,
  KAMIGAKARI_SHIELD_CATEGORY,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-catalog';
import {
  KAMIGAKARI_FIELD_NAMES as N,
  KAMIGAKARI_SECTION_NAMES as S,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-reference-names';

/** 攻撃の種類。物理か魔法か */
export type KamigakariAttackKind = 'physical' | 'magical';

/** 攻撃の種類ごとの、判定の名前とダメージの名前 */
export const KAMIGAKARI_ATTACK_NAMES: Readonly<
  Record<KamigakariAttackKind, { readonly check: string; readonly damage: string }>
> = {
  physical: { check: '命中判定', damage: '物理ダメージ' },
  magical: { check: '発動判定', damage: '魔法ダメージ' },
};

/** 攻撃の武器。武器のグループと攻撃の種類 */
export interface KamigakariAttackWeapon {
  /** 武器のグループ */
  readonly group: PieceGroup;
  /** 攻撃の種類。カテゴリが魔法なら魔法、ほかは物理 */
  readonly kind: KamigakariAttackKind;
}

/**
 * ゲームデータから攻撃の武器を選ぶ。名前が武器のセクションの名前の最初のセクションのグループのうち、
 * 装備の項目の値が「○」で、カテゴリの項目の値が空の文字でも「盾」でもないグループを、セクションの順に並べる。
 *
 * @param gameData 神我狩のゲームデータ
 * @returns 攻撃の武器の並び。武器のセクションがなければ空の並び
 */
export function kamigakariAttackWeaponsOf(gameData: readonly PieceSection[]): KamigakariAttackWeapon[] {
  const groups = gameData.find((section) => section.name === S.weapon)?.groups ?? [];
  return groups.filter(isAttackGroup).map((group) => ({ group, kind: kindOf(fieldValueOf(group, N.weaponCategory)) }));
}

/**
 * 武器のグループが攻撃の武器かを見る。
 *
 * @param group 武器のグループ
 * @returns 装備の項目の値が「○」で、カテゴリの項目の値が空の文字でも「盾」でもなければ true
 */
function isAttackGroup(group: PieceGroup): boolean {
  const category = fieldValueOf(group, N.weaponCategory);
  return (
    fieldValueOf(group, N.weaponEquipped) === KAMIGAKARI_EQUIPPED_MARK &&
    category !== '' &&
    category !== KAMIGAKARI_SHIELD_CATEGORY
  );
}

/**
 * カテゴリから攻撃の種類を決める。
 *
 * @param category カテゴリの項目の値
 * @returns カテゴリが「魔法」なら魔法、ほかは物理
 */
function kindOf(category: string): KamigakariAttackKind {
  return category === KAMIGAKARI_MAGIC_CATEGORY ? 'magical' : 'physical';
}
