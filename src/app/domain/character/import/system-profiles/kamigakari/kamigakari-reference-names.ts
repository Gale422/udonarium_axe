/**
 * 神我狩の参照の名前。
 *
 * 欄・パレット・計算の欄の式・使う人がチャットに書く操作の間の約束。欄と中の見出しの名前、決まった項目の名前、
 * 生命燃焼時の生命力の項目までの見出しの道を決める。
 * 欄の見た目と、パレットの文面は持たない。
 */
import { fieldPathOf } from '@axe/domain/character/import/imported-fields';
import { KamigakariAbility } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-catalog';

/** 欄（見出し）の名前 */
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

/** 表で見せない欄の、中の見出しの名前 */
export const BASIC_GROUP_NAME = '基本';

/**
 * 決まった項目の名前のうち、能力値のほかのもの。
 * 名前だけの参照で読む項目の名前は、ほかの項目と表の列の名前と重ならない名前にする。表の列と所持品の項目のように、
 * 見出しをたどる参照だけで読む項目どうしは、重なってよい。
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
  talentTiming: 'タイミング',
  talentRange: '距離',
  talentTarget: '対象',
  talentCost: 'コスト',
  talentLimit: '制限',
  talentEffect: '効果',
  talentSource: '取得元',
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

/** 生命燃焼時の生命力の項目までの、見出しの道 */
export const LIFE_BURN_PATH: readonly string[] = fieldPathOf(
  KAMIGAKARI_SECTION_NAMES.battle,
  BASIC_GROUP_NAME,
  KAMIGAKARI_FIELD_NAMES.lifeBurn
);
