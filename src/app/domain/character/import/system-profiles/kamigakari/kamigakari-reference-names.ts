/**
 * 神我狩の参照の名前。
 *
 * ゲームデータとパレットと計算の欄の式と使う人がチャットに書く操作の間の約束。セクションとグループ「基本」と
 * 決まった項目の名前、能力値の並びと名前と能力値の項目の名前と、生命燃焼時の生命力と武器のグループの項目と
 * 特性とタレントの説明の項目までの道を決める。特性とタレントの説明の項目の名前は行の名前。
 * ゲームデータの見た目とパレットの文面は持たない。
 */
import type { KamigakariAbilityId } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';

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

/** セクションの名前 */
export const KAMIGAKARI_SECTION_NAMES = {
  resource: 'リソース',
  ability: '能力値',
  battle: '戦闘能力値',
  weapon: '武器',
  talent: '特性とタレント',
  item: '所持品',
  connection: 'コネクション',
  profile: 'プロフィール',
} as const;

/** 決まったグループの名前 */
export const BASIC_GROUP_NAME = '基本';

/**
 * 決まった項目の名前のうち、能力値のほかのもの。
 * 名前だけの参照で読む項目の名前は、ほかの項目の名前と重ならない名前にする。武器と所持品のグループの項目のように、
 * 道をたどる参照だけで読む項目どうしは、重なってよい。
 */
export const KAMIGAKARI_FIELD_NAMES = {
  life: '生命力',
  spiritMarks: '霊紋',
  emotions: '感情',
  initiative: '行動値',
  movement: '移動力',
  fullMovement: '全力移動',
  armor: '装甲',
  barrier: '結界',
  mainAbility: '主能力値',
  accuracy: '命中',
  evasion: '回避',
  activation: '発動',
  resistance: '抵抗',
  insight: '看破',
  physicalDamage: '物D',
  magicalDamage: '魔D',
  dualAccuracy: '両手攻撃の命中値',
  dualDamage: '両手攻撃のダメージ値',
  lifeBurn: '生命燃焼時の生命力',
  weaponEquipped: '装備',
  weaponGrip: '用法',
  weaponCategory: 'カテゴリ',
  weaponRange: '距離',
  weaponTarget: '対象',
  weaponResist: '抵抗時',
  weaponAccuracy: '命中値',
  weaponDamage: 'ダメージ値',
  weaponNotes: '備考',
  itemCount: '個数',
  itemNotes: '備考',
  connectionRelation: '関係',
  level: 'レベル',
  species: '種族',
  mainTitle: 'メイン称号',
  subTitle: 'サブ称号',
  surfaceJob: '表の職業',
  organization: '組織',
  sex: '性別',
  age: '年齢',
  origin: '経緯',
  markPosition: '霊紋の位置',
  markShape: '霊紋の形',
  purpose: '目的',
  money: '所持金',
  memo: 'その他メモ',
  sheetUrl: '参照元',
} as const;

/** 能力値 1 つの、能力基本値と判定値の項目の名前 */
export interface AbilityFieldNames {
  readonly base: string;
  readonly check: string;
}

/**
 * 能力値の項目の名前を決める。判定値はルールの名前（例: 「体力」）、能力基本値は名前の後ろに「基本値」を付けた名前。
 *
 * @param ability 能力値
 * @returns 能力基本値と判定値の項目の名前
 */
export function abilityFieldNames(ability: KamigakariAbility): AbilityFieldNames {
  return { base: `${ability.name}基本値`, check: ability.name };
}

/** 生命燃焼時の生命力の項目までの道 */
export const LIFE_BURN_PATH: readonly string[] = [
  KAMIGAKARI_SECTION_NAMES.battle,
  BASIC_GROUP_NAME,
  KAMIGAKARI_FIELD_NAMES.lifeBurn,
];

/**
 * 武器のグループの項目までの道を作る。
 *
 * @param groupName 武器のグループの名前
 * @param fieldName 項目の名前
 * @returns 武器のセクションとグループと項目の名前の並び
 */
export function kamigakariWeaponFieldPathOf(groupName: string, fieldName: string): string[] {
  return [KAMIGAKARI_SECTION_NAMES.weapon, groupName, fieldName];
}

/**
 * 特性とタレントの説明の項目までの道を作る。説明の項目の名前は特性とタレントの行の名前。
 *
 * @param talentName 特性とタレントの行の名前
 * @returns 特性とタレントのセクションとグループ「基本」と説明の項目の名前の並び
 */
export function kamigakariTalentDescriptionPathOf(talentName: string): string[] {
  return [KAMIGAKARI_SECTION_NAMES.talent, BASIC_GROUP_NAME, talentName];
}
