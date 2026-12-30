/** 神我狩のキャラクターが持つ値 */

/** 能力値の名前 */
export const KAMIGAKARI_ABILITIES = ['体力', '敏捷', '知性', '精神', '幸運'] as const;

/** 戦闘能力値のうち、判定をするものの名前 */
export const KAMIGAKARI_BATTLE_CHECKS = ['命中', '回避', '発動', '抵抗', '看破'] as const;

/** 判定 */
export interface KamigakariCheck {
  /** 振る 6 面ダイスの数 */
  readonly dice: string;
  /** ダイスの目に足す値 */
  readonly value: string;
}

/** 能力値の、能力基本値と判定 */
interface KamigakariAbility extends KamigakariCheck {
  readonly base: string;
}

/** 武器と盾の表の行 */
export interface KamigakariWeapon {
  readonly name: string;
  /** 装備のチェックがあるか */
  readonly equipped: boolean;
  /** 用法 */
  readonly grip: string;
  readonly category: string;
  readonly range: string;
  readonly target: string;
  /** 抵抗 */
  readonly resist: string;
  /** この武器で攻撃する時の、命中か発動 */
  readonly accuracy: string;
  /** この武器で攻撃する時のダメージ */
  readonly damage: string;
  readonly notes: string;
}

/** 特性とタレントの表の行 */
export interface KamigakariTalent {
  readonly name: string;
  readonly timing: string;
  readonly range: string;
  readonly target: string;
  readonly cost: string;
  readonly limit: string;
  readonly effect: string;
  /** 取得元 */
  readonly source: string;
}

/** 所持品の表の行 */
interface KamigakariItem {
  readonly name: string;
  readonly count: string;
  readonly notes: string;
}

/** コネクションの表の行 */
interface KamigakariConnection {
  readonly name: string;
  readonly relation: string;
  /** 感情の現在値に数えるか */
  readonly countsAsEmotion: boolean;
}

/** プロフィール */
export interface KamigakariProfile {
  readonly level: string;
  /** 種族の名前 */
  readonly species: string;
  /** 種族の型 */
  readonly speciesType: string;
  readonly mainTitle: string;
  readonly mainTitleType: string;
  readonly subTitle: string;
  readonly subTitleType: string;
  /** 表の職業 */
  readonly surfaceJob: string;
  readonly organization: string;
  readonly sex: string;
  readonly age: string;
  /** 経緯 */
  readonly origin: string;
  /** 霊紋の位置 */
  readonly markPosition: string;
  /** 霊紋の形 */
  readonly markShape: string;
  /** 目的 */
  readonly purpose: string;
  /** 所持金 */
  readonly money: string;
  readonly memo: string;
  readonly sheetUrl: string;
}

/** 神我狩のキャラクター。表はどれもシートの順に全部の行を持つ */
export interface KamigakariCharacter {
  /** 生命力の最大値 */
  readonly life: string;
  /** 行動値 */
  readonly initiative: string;
  readonly movement: string;
  /** 全力移動 */
  readonly fullMovement: string;
  /** 装甲 */
  readonly armor: string;
  /** 結界 */
  readonly barrier: string;
  readonly abilities: Readonly<Record<(typeof KAMIGAKARI_ABILITIES)[number], KamigakariAbility>>;
  readonly battleChecks: Readonly<Record<(typeof KAMIGAKARI_BATTLE_CHECKS)[number], KamigakariCheck>>;
  /** 物D */
  readonly physicalDamage: string;
  /** 魔D */
  readonly magicalDamage: string;
  /** 両手攻撃の命中値とダメージ値 */
  readonly dualAttack: { readonly accuracy: string; readonly damage: string };
  readonly weapons: readonly KamigakariWeapon[];
  readonly talents: readonly KamigakariTalent[];
  readonly items: readonly KamigakariItem[];
  readonly connections: readonly KamigakariConnection[];
  readonly profile: KamigakariProfile;
}
