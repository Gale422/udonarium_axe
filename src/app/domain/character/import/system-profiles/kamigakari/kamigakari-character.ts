/**
 * 神我狩のキャラクター。
 *
 * ルールの言葉で見たキャラクター。リソースの値、能力値、戦闘能力値、両手攻撃の値、武器と盾と特性とタレントと
 * 所持品とコネクションの表の全部の行、プロフィール、シートのアドレスを持つ。値は取り込む値の文字で持ち、
 * 選択の欄は言葉で持ち、武器の装備はチェックの有無で持つ。名前と発言の色、霊紋と感情、サイトの項目名と
 * アックスの名前は持たない。
 */

/** 能力値の識別子 */
export type KamigakariAbilityId = 'body' | 'agility' | 'intellect' | 'spirit' | 'luck';

/** 能力値 1 つの、能力基本値と判定値 */
export interface KamigakariAbilityValues {
  readonly base: string;
  readonly check: string;
}

/** 戦闘能力値。回避は装備を足した値 */
export interface KamigakariBattleValues {
  readonly accuracy: string;
  readonly evasion: string;
  readonly activation: string;
  readonly resistance: string;
  readonly insight: string;
  readonly physicalDamage: string;
  readonly magicalDamage: string;
}

/** 両手攻撃のときの、武器の合計の命中とダメージ */
export interface KamigakariDualAttack {
  readonly accuracy: string;
  readonly damage: string;
}

/** 武器と盾の表の 1 行 */
export interface KamigakariWeapon {
  readonly name: string;
  /** 装備のチェックがあるか */
  readonly equipped: boolean;
  /** 用法の言葉。ないときは空の文字 */
  readonly grip: string;
  /** カテゴリの言葉。ないときは空の文字 */
  readonly category: string;
  readonly range: string;
  readonly target: string;
  /** 抵抗 */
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
  /** 個 */
  readonly count: string;
  readonly notes: string;
}

/** コネクションの表の 1 行 */
export interface KamigakariConnection {
  readonly name: string;
  readonly relation: string;
}

/** ライフパスの名称 */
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
  readonly level: string;
  readonly species: string;
  /** 種族の型の言葉。ないときは空の文字 */
  readonly speciesType: string;
  readonly mainTitle: string;
  /** メイン称号のタイプの言葉。ないときは空の文字 */
  readonly mainTitleType: string;
  readonly subTitle: string;
  /** サブ称号のタイプの言葉。ないときは空の文字 */
  readonly subTitleType: string;
  readonly surfaceJob: string;
  readonly organization: string;
  readonly sex: string;
  readonly age: string;
  readonly lifePath: KamigakariLifePath;
  /** 現在の所持金 */
  readonly money: string;
  readonly memo: string;
  /** シートの表示画面のアドレス。ないときは空の文字 */
  readonly sheetUrl: string;
}

/** 神我狩のキャラクター */
export interface KamigakariCharacter {
  /** 戦闘能力値の生命 */
  readonly life: string;
  /** 合計値の行動 */
  readonly initiative: string;
  readonly movement: string;
  readonly fullMovement: string;
  readonly armor: string;
  readonly barrier: string;
  readonly abilities: Readonly<Record<KamigakariAbilityId, KamigakariAbilityValues>>;
  readonly battle: KamigakariBattleValues;
  readonly dualAttack: KamigakariDualAttack;
  /** 武器と盾の表の全部の行（表の順） */
  readonly weapons: readonly KamigakariWeapon[];
  /** 特性とタレントの表の全部の行（表の順） */
  readonly talents: readonly KamigakariTalent[];
  /** 所持品の表の全部の行（表の順） */
  readonly items: readonly KamigakariItem[];
  /** コネクションの表の全部の行（表の順） */
  readonly connections: readonly KamigakariConnection[];
  readonly profile: KamigakariProfile;
}
