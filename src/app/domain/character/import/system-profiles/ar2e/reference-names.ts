/**
 * アリアンロッド2E の参照の名前。
 *
 * ゲームデータとパレットが同じ項目を指す名前の約束。決まった項目の名前と、能力値の名前の並びと、
 * 〇〇と〇〇ダイスの項目の名前と元の能力値を持つ判定の並びと、行の手ごとの命中と攻撃力の項目の名前と、
 * リソースの項目とスキルの説明の項目までの道を決める。ゲームデータの見た目、パレットの文面、サイトの項目名は持たない。
 */
import type { Ar2eAbilityId, Ar2eCheckId } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import type { AttackHand } from '@axe/domain/character/import/system-profiles/ar2e/attack-plan';

/**
 * 決まった項目の名前のうち、能力値と判定以外のもの。
 * 名前は、ゆとシートの自動パレットの変数名にそろえる。
 */
export const AR2E_FIELD_NAMES = {
  hp: 'HP',
  mp: 'MP',
  fate: 'フェイト',
  fateLimit: 'フェイト使用上限',
  initiative: '行動値',
  movement: '移動力',
  physicalDefense: '物理防御力',
  magicalDefense: '魔法防御力',
  accuracyDice: '命中ダイス',
  accuracy: '命中',
  attackDice: '攻撃ダイス',
  attack: '攻撃力',
  evasionDice: '回避ダイス',
  evasion: '回避',
  rightAccuracy: '右手命中',
  rightAttack: '右手攻撃力',
  leftAccuracy: '左手命中',
  leftAttack: '左手攻撃力',
  money: '所持金',
  items: '携行品・所持品の内容',
  geisGrowth: '成長点',
  geisNote: '恩恵・束縛など',
  connectionRelation: '関係',
  connectionNote: '備考',
  player: 'PL',
  level: 'CL',
  race: '種族',
  gender: '性別',
  age: '年齢',
  mainClass: 'メインクラス',
  supportClass: 'サポートクラス',
  titleClass: '称号クラス',
  guild: '所属ギルド',
  note: '容姿・経歴・その他メモ',
  sheetUrl: '参照元',
} as const;

/** スキルのセクションの名前 */
export const SKILL_SECTION_NAME = 'スキル';

/** リソースのセクションの名前 */
export const RESOURCE_SECTION_NAME = 'リソース';

/** リソースのセクションのグループの名前 */
export const RESOURCE_GROUP_NAME = '基本';

/**
 * リソースのセクションの項目までの道を作る。
 *
 * @param name リソースのセクションの項目の名前
 * @returns リソースのセクションとグループと項目の名前の並び
 */
export function resourceFieldPath(name: string): readonly string[] {
  return [RESOURCE_SECTION_NAME, RESOURCE_GROUP_NAME, name];
}

/** 能力値 */
export interface Ar2eAbility {
  readonly id: Ar2eAbilityId;
  /** 能力値の名前（例: 筋力） */
  readonly name: string;
}

/** 能力値の並び（仕様書の順） */
export const AR2E_ABILITIES: readonly Ar2eAbility[] = [
  { id: 'str', name: '筋力' },
  { id: 'dex', name: '器用' },
  { id: 'agi', name: '敏捷' },
  { id: 'int', name: '知力' },
  { id: 'sen', name: '感知' },
  { id: 'mnd', name: '精神' },
  { id: 'luk', name: '幸運' },
];

/**
 * 能力値を識別子で引く。
 *
 * @param id 能力値の識別子
 * @returns 能力値
 */
export function ar2eAbilityOf(id: Ar2eAbilityId): Ar2eAbility {
  return AR2E_ABILITIES.find((ability) => ability.id === id)!;
}

/**
 * 能力値のセクションの、基本値と能力値の項目の名前（例: 筋力基本値、筋力）を作る。
 *
 * @param ability 能力値
 * @returns 基本値と能力値の項目の名前
 */
export function abilityFieldNames(ability: Ar2eAbility): { readonly base: string; readonly bonus: string } {
  return { base: `${ability.name}基本値`, bonus: ability.name };
}

/** 判定の種類。能力値判定か特殊な判定 */
export type Ar2eCheckKind = 'ability' | 'special';

/** 判定 */
export interface Ar2eCheck {
  readonly id: Ar2eCheckId;
  readonly kind: Ar2eCheckKind;
  /** 固定値の項目の名前（〇〇。例: 筋力判定、トラップ探知、魔術判定） */
  readonly name: string;
  /** ダイス数の項目の名前（〇〇ダイス。例: 筋力判定ダイス） */
  readonly diceName: string;
  /** 元の能力値 */
  readonly ability: Ar2eAbility;
}

/** 判定の並び。能力値判定の 7 つの後に、特殊な判定の 8 つ（仕様書の順） */
export const AR2E_CHECKS: readonly Ar2eCheck[] = [
  ...AR2E_ABILITIES.map((ability) => checkOf(ability.id, 'ability', `${ability.name}判定`, ability.id)),
  checkOf('trapDetect', 'special', 'トラップ探知', 'sen'),
  checkOf('trapRelease', 'special', 'トラップ解除', 'dex'),
  checkOf('dangerDetect', 'special', '危険感知', 'sen'),
  checkOf('enemyLore', 'special', 'エネミー識別', 'int'),
  checkOf('appraisal', 'special', 'アイテム鑑定', 'int'),
  checkOf('magic', 'special', '魔術判定', 'int'),
  checkOf('song', 'special', '呪歌判定', 'mnd'),
  checkOf('alchemy', 'special', '錬金術判定', 'dex'),
];

/**
 * 行の手の、命中と攻撃力の項目の名前を引く。
 *
 * @param hand 行の手
 * @returns 命中と攻撃力の項目の名前
 */
export function handFieldNames(hand: AttackHand): HandFieldNames {
  return HAND_FIELD_NAMES[hand];
}

/** 命中と攻撃力の項目の名前 */
interface HandFieldNames {
  readonly accuracy: string;
  readonly attack: string;
}

/** 行の手ごとの、命中と攻撃力の項目の名前 */
const HAND_FIELD_NAMES: Readonly<Record<AttackHand, HandFieldNames>> = {
  right: { accuracy: AR2E_FIELD_NAMES.rightAccuracy, attack: AR2E_FIELD_NAMES.rightAttack },
  left: { accuracy: AR2E_FIELD_NAMES.leftAccuracy, attack: AR2E_FIELD_NAMES.leftAttack },
  total: { accuracy: AR2E_FIELD_NAMES.accuracy, attack: AR2E_FIELD_NAMES.attack },
};

/**
 * スキルの説明の項目までの道を作る。
 *
 * @param timingName スキルのタイミングの名前
 * @param skillName スキル名
 * @returns スキルのセクションとタイミングの名前のグループとスキル名の項目の名前の並び
 */
export function ar2eSkillDescriptionPathOf(timingName: string, skillName: string): string[] {
  return [SKILL_SECTION_NAME, timingName, skillName];
}

/**
 * 判定を作る。ダイス数の項目の名前は、固定値の項目の名前の後ろに「ダイス」を付けた名前。
 *
 * @param id 判定の識別子
 * @param kind 判定の種類
 * @param name 固定値の項目の名前
 * @param abilityId 元の能力値の識別子
 * @returns 判定
 */
function checkOf(id: Ar2eCheckId, kind: Ar2eCheckKind, name: string, abilityId: Ar2eAbilityId): Ar2eCheck {
  return { id, kind, name, diceName: `${name}ダイス`, ability: ar2eAbilityOf(abilityId) };
}
