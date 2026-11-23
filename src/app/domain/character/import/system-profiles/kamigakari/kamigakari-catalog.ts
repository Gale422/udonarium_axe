/**
 * 神我狩の一覧。
 *
 * ルールが決めている固定の一覧と決まった値。能力値の並びと名前、武器のカテゴリと用法、そのうち攻撃に使うカテゴリと
 * 魔法のカテゴリ、種族の型と称号のタイプ、霊紋と感情の決まった値、生命燃焼の後の生命力の元の能力値、判定のダイスを持つ。
 * キャラクターごとの値と、サイトの項目名と番号は持たない。
 */

/** 能力値の識別子 */
export type KamigakariAbilityId = 'body' | 'agility' | 'intellect' | 'spirit' | 'luck';

/** 能力値の識別子と、ルールの名前 */
export interface KamigakariAbility {
  readonly id: KamigakariAbilityId;
  readonly name: string;
}

/** 能力値の並び（体力、敏捷、知性、精神、幸運） */
export const KAMIGAKARI_ABILITIES: readonly KamigakariAbility[] = [
  { id: 'body', name: '体力' },
  { id: 'agility', name: '敏捷' },
  { id: 'intellect', name: '知性' },
  { id: 'spirit', name: '精神' },
  { id: 'luck', name: '幸運' },
];

/** 種族の型 */
export type KamigakariSpeciesType = '戦士' | '汎用' | '魔法';

/** 称号のタイプ */
export type KamigakariTitleType = 'A' | 'B';

/** 武器の用法 */
export type KamigakariArmsGrip = '片手' | '両手';

/** 武器のカテゴリ */
export type KamigakariArmsCategory = '肉弾/剣' | '肉弾/槍' | '肉弾/斧' | '肉弾/槌' | '射撃' | '射撃/※' | '魔法' | '盾';

/** 攻撃に使う武器のカテゴリ（盾のほかの全部） */
export const KAMIGAKARI_ATTACK_CATEGORIES: ReadonlySet<KamigakariArmsCategory> = new Set<KamigakariArmsCategory>([
  '肉弾/剣',
  '肉弾/槍',
  '肉弾/斧',
  '肉弾/槌',
  '射撃',
  '射撃/※',
  '魔法',
]);

/** 魔法の武器のカテゴリ。命中が発動、ダメージが魔D を元にする */
export const KAMIGAKARI_MAGIC_CATEGORY: KamigakariArmsCategory = '魔法';

/** 霊紋の、始まりの値と最大値 */
export const KAMIGAKARI_SPIRIT_MARKS = 22;

/** 感情の、始まりに埋まっている枠の数と、枠の数 */
export const KAMIGAKARI_EMOTIONS = { filled: 3, slots: 7 } as const;

/** 生命燃焼の後の生命力になる能力基本値の能力値 */
export const KAMIGAKARI_LIFE_BURN_ABILITY: KamigakariAbilityId = 'body';

/** 判定のダイス */
export const KAMIGAKARI_CHECK_DICE = '2D6';
