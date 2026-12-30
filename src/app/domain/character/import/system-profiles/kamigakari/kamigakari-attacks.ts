/** 神我狩の攻撃に使う武器と、両手攻撃 */
import { markedName, pathReferenceTo } from '@axe/domain/character/import/axe-notation';
import {
  fieldValueOf,
  groupsOfSection,
  type PieceSection,
} from '@axe/domain/character/import/sheet-import-piece-contents';

/** 攻撃の種類。判定のダイスと、判定の名前と、ダメージの名前 */
interface KamigakariAttackKind {
  readonly dice: string;
  readonly check: string;
  readonly damage: string;
}

const PHYSICAL: KamigakariAttackKind = { dice: '{命中ダイス}D6', check: '命中判定', damage: '物理ダメージ' };
const MAGICAL: KamigakariAttackKind = { dice: '{発動ダイス}D6', check: '発動判定', damage: '魔法ダメージ' };

/** 攻撃 */
interface KamigakariAttack {
  readonly kind: KamigakariAttackKind;
  /** 行に書く武器の名前 */
  readonly weaponName: string;
  /** 命中値を読む参照。命中値が空なら空の文字 */
  readonly accuracy: string;
  /** ダメージ値を読む参照。ダメージ値が空なら空の文字 */
  readonly damage: string;
}

/**
 * ゲームデータから、攻撃に使う武器ごとの攻撃と、その後ろの両手攻撃を作る。
 * @param gameData 神我狩のゲームデータ
 * @returns 並べる順の攻撃。両手攻撃は、攻撃に使う武器が 2 つ以上の時だけ入る
 */
export function kamigakariAttacksOf(gameData: readonly PieceSection[]): KamigakariAttack[] {
  const attacks = groupsOfSection(gameData, '武器')
    .map((group) => ({ group, category: fieldValueOf(group, 'カテゴリ') }))
    .filter(({ group, category }) => fieldValueOf(group, '装備') === '○' && !['', '盾'].includes(category))
    .map(({ group, category }) => {
      const filledReferenceTo = (fieldName: string) =>
        fieldValueOf(group, fieldName) && pathReferenceTo('武器', group.name, fieldName);
      return {
        kind: category === '魔法' ? MAGICAL : PHYSICAL,
        weaponName: markedName(group.name),
        accuracy: filledReferenceTo('命中値'),
        damage: filledReferenceTo('ダメージ値'),
      };
    });
  if (attacks.length < 2) return attacks;

  const [battle] = groupsOfSection(gameData, '戦闘能力値');
  const dualAttack = {
    kind: attacks[0].kind,
    weaponName: attacks[0].weaponName + attacks[attacks.length - 1].weaponName,
    accuracy: fieldValueOf(battle, '両手攻撃の命中値') && '{両手攻撃の命中値}',
    damage: fieldValueOf(battle, '両手攻撃のダメージ値') && '{両手攻撃のダメージ値}',
  };
  return [...attacks, dualAttack];
}
