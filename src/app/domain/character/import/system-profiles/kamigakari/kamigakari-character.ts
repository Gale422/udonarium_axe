/**
 * 神我狩のキャラクター。
 *
 * ルールの言葉で見たキャラクター。どのサイトから読んだかと、アックスでの名前は持たない。
 * 霊紋と感情は、どのキャラクターも同じ値で始まるルールの値なので、持たない。
 * 数は、読めなければ null。文字は、書かれたまま。
 */
import {
  KamigakariAbilityId,
  KamigakariArmsCategory,
  KamigakariArmsGrip,
  KamigakariSpeciesType,
  KamigakariTitleType,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-catalog';

/** 能力値 1 つの、能力基本値と判定値 */
export interface KamigakariAbilityValues {
  readonly base: number | null;
  readonly check: number | null;
}

/** 戦闘能力値。回避は装備を足した値 */
export interface KamigakariBattleValues {
  readonly accuracy: number | null;
  readonly evasion: number | null;
  readonly activation: number | null;
  readonly resistance: number | null;
  readonly insight: number | null;
  readonly physicalDamage: number | null;
  readonly magicalDamage: number | null;
}

/** 両手攻撃のときの、武器の合計の命中とダメージ */
export interface KamigakariDualAttack {
  readonly accuracy: number | null;
  readonly damage: number | null;
}

/** 武器と盾の表の 1 行 */
export interface KamigakariWeapon {
  readonly name: string;
  readonly equipped: boolean;
  /** 用法。なしなら null */
  readonly grip: KamigakariArmsGrip | null;
  /** カテゴリ。なしなら null */
  readonly category: KamigakariArmsCategory | null;
  readonly range: string;
  readonly target: string;
  /** 抵抗されたときの扱い */
  readonly resist: string;
  /** 命中/発動の合計 */
  readonly accuracy: string;
  /** ダメージの合計 */
  readonly damage: string;
  /** 備考と強化の内容 */
  readonly notes: string;
}

/** 特性とタレントの表の 1 行 */
export interface KamigakariTalent {
  readonly name: string;
  readonly timing: string;
  readonly range: string;
  readonly target: string;
  readonly cost: string;
  readonly limit: string;
  readonly effect: string;
  readonly source: string;
}

/** 所持品の表の 1 行 */
export interface KamigakariItem {
  readonly name: string;
  /** 個数。数でなければ null */
  readonly count: number | null;
  readonly notes: string;
}

/** コネクションの表の 1 行 */
export interface KamigakariConnection {
  readonly name: string;
  readonly relation: string;
}

/** ライフパスの名前 */
export interface KamigakariLifePath {
  /** 経緯 */
  readonly origin: string;
  /** 霊紋の位置 */
  readonly markPosition: string;
  /** 霊紋の形 */
  readonly markShape: string;
  /** 目的 */
  readonly purpose: string;
}

/** プロフィール */
export interface KamigakariProfile {
  readonly level: number | null;
  readonly species: string;
  /** 種族の型。なしなら null */
  readonly speciesType: KamigakariSpeciesType | null;
  readonly mainTitle: string;
  /** メイン称号のタイプ。なしなら null */
  readonly mainTitleType: KamigakariTitleType | null;
  readonly subTitle: string;
  /** サブ称号のタイプ。なしなら null */
  readonly subTitleType: KamigakariTitleType | null;
  readonly surfaceJob: string;
  readonly organization: string;
  readonly sex: string;
  readonly age: string;
  readonly lifePath: KamigakariLifePath;
  readonly money: number | null;
  readonly memo: string;
  /** シートの画面のアドレス。ないときは空 */
  readonly sheetUrl: string;
}

/** 神我狩のキャラクター */
export interface KamigakariCharacter {
  readonly name: string;
  /** チャットの色（`#rgb` か `#rrggbb`）。ないときは空 */
  readonly color: string;
  readonly life: number | null;
  readonly initiative: number | null;
  readonly movement: number | null;
  readonly fullMovement: number | null;
  readonly armor: number | null;
  readonly barrier: number | null;
  readonly abilities: Readonly<Record<KamigakariAbilityId, KamigakariAbilityValues>>;
  readonly battle: KamigakariBattleValues;
  readonly dualAttack: KamigakariDualAttack;
  /** 武器と盾（表の順） */
  readonly weapons: readonly KamigakariWeapon[];
  /** 特性とタレント（表の順） */
  readonly talents: readonly KamigakariTalent[];
  /** 所持品（表の順） */
  readonly items: readonly KamigakariItem[];
  /** コネクション（表の順） */
  readonly connections: readonly KamigakariConnection[];
  readonly profile: KamigakariProfile;
}
