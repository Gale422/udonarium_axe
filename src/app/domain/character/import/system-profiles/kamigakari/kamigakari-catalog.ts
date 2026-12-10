/**
 * 神我狩の一覧。
 *
 * ルールが決めている固定の一覧と決まった値。種族の型と称号のタイプと武器の用法とカテゴリの言葉の一覧、
 * 盾と魔法のカテゴリ、装備の印、用法の既定、霊紋と感情の決まった値、生命燃焼の後の生命力の元の能力値、
 * 判定のダイスを持つ。キャラクターごとの値と、サイトの項目名と番号は持たない。
 */
import type { KamigakariAbilityId } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';

/** 種族の型の言葉 */
export const KAMIGAKARI_SPECIES_TYPES: readonly string[] = ['戦士', '汎用', '魔法'];

/** 称号のタイプの言葉 */
export const KAMIGAKARI_TITLE_TYPES: readonly string[] = ['A', 'B'];

/** 武器の用法の言葉 */
export const KAMIGAKARI_ARMS_GRIPS: readonly string[] = ['片手', '両手'];

/** 武器の用法の既定 */
export const KAMIGAKARI_DEFAULT_GRIP = '片手';

/** 武器のカテゴリの言葉 */
export const KAMIGAKARI_ARMS_CATEGORIES: readonly string[] = [
  '肉弾/剣',
  '肉弾/槍',
  '肉弾/斧',
  '肉弾/槌',
  '射撃',
  '射撃/※',
  '魔法',
  '盾',
];

/** 盾のカテゴリ。攻撃に使わない */
export const KAMIGAKARI_SHIELD_CATEGORY = '盾';

/** 魔法の武器のカテゴリ。命中が発動、ダメージが魔D を元にする */
export const KAMIGAKARI_MAGIC_CATEGORY = '魔法';

/** 武器を装備していることを表す、装備の項目の値 */
export const KAMIGAKARI_EQUIPPED_MARK = '○';

/** 霊紋の、始まりの値と最大値 */
export const KAMIGAKARI_SPIRIT_MARKS = '22';

/** 感情の枠の数 */
export const KAMIGAKARI_EMOTION_SLOTS = '7';

/** 生命燃焼の後の生命力になる能力基本値の能力値 */
export const KAMIGAKARI_LIFE_BURN_ABILITY: KamigakariAbilityId = 'body';

/** 判定のダイス */
export const KAMIGAKARI_CHECK_DICE = '2D6';
