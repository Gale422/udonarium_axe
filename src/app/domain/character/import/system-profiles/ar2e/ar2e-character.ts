/**
 * アリアンロッド2E のキャラクター。
 *
 * ルールの言葉で見たキャラクター。リソースと能力値と判定と戦闘の値、右手と左手に持つものと合計の仕方、
 * 装備の表の欄の値、スキルと誓約とコネクションと所持品の表の全部の行、携行品・所持品の書かれた内容と
 * 所持金、プロフィール、シートのアドレスを持つ。値は取り込む値か、取り込む値から決めた言葉の文字で持ち、
 * ない値は空の文字で持つ。名前と発言の色と、サイトの項目名とアックスの名前は持たない。
 */

/** 能力値の識別子 */
export type Ar2eAbilityId = 'str' | 'dex' | 'agi' | 'int' | 'sen' | 'mnd' | 'luk';

/** 特殊な判定の識別子 */
export type Ar2eSpecialCheckId =
  'trapDetect' | 'trapRelease' | 'dangerDetect' | 'enemyLore' | 'appraisal' | 'magic' | 'song' | 'alchemy';

/** 判定の識別子。能力値の判定は、能力値と同じ識別子 */
export type Ar2eCheckId = Ar2eAbilityId | Ar2eSpecialCheckId;

/** 装備の表の行の識別子。右手、左手、頭、胴、補助、装身具、スキル、他 */
export type Ar2eEquipmentRowId = 'right' | 'left' | 'head' | 'body' | 'support' | 'accessory' | 'skill' | 'other';

/** 右手と左手の合計の仕方の言葉 */
export type Ar2eHandedness = '合計しない' | '両手を合計' | '命中のみ合計' | '全部表示';

/** HP、MP、フェイト、フェイト使用上限。値は書かれたまま */
export interface Ar2eResources {
  readonly hp: string;
  readonly mp: string;
  readonly fate: string;
  /** フェイト使用上限 */
  readonly fateLimit: string;
}

/** 能力値 1 つの値。値は書かれたまま */
export interface Ar2eAbilityScore {
  /** 基本値 */
  readonly base: string;
  /** 能力値（ボーナス） */
  readonly bonus: string;
}

/** 判定の振り方。値は書かれたまま */
export interface Ar2eCheckScore {
  /** ダイス数 */
  readonly dice: string;
  /** 固定値 */
  readonly modifier: string;
}

/** 右手と左手で分かれる値（命中、攻撃力）。値は書かれたまま */
export interface Ar2eHandedScore {
  /** ダイス数 */
  readonly dice: string;
  /** 合計 */
  readonly total: string;
  readonly right: string;
  readonly left: string;
}

/** 戦闘の値。値は書かれたまま */
export interface Ar2eBattle {
  readonly accuracy: Ar2eHandedScore;
  readonly attack: Ar2eHandedScore;
  readonly evasion: Ar2eCheckScore;
  readonly physicalDefense: string;
  readonly magicalDefense: string;
  /** 行動値 */
  readonly initiative: string;
  /** 移動力 */
  readonly movement: string;
}

/** 手に持つもの。値は書かれたまま */
export interface Ar2eHand {
  readonly name: string;
  /** 種別 */
  readonly type: string;
  /** その手の品の攻撃力の欄の値。戦闘の値の合計でない */
  readonly attack: string;
}

/** 右手と左手に持つもの */
export interface Ar2eHands {
  readonly right: Ar2eHand;
  readonly left: Ar2eHand;
}

/** 装備の表の 1 行の欄の値。値は書かれたまま */
export interface Ar2eEquipmentRow {
  /** 攻撃力 */
  readonly attack: string;
  /** 物理防御 */
  readonly physicalDefense: string;
  /** 魔法防御 */
  readonly magicalDefense: string;
}

/** スキルの表の 1 行。取得元のほかの値は書かれたまま */
export interface Ar2eSkill {
  /** 名称 */
  readonly name: string;
  /** 取得元の言葉 */
  readonly source: string;
  /** 分類 */
  readonly category: string;
  /** SL */
  readonly level: string;
  readonly timing: string;
  /** 判定 */
  readonly check: string;
  readonly target: string;
  readonly range: string;
  readonly cost: string;
  /** 使用条件 */
  readonly requirement: string;
  /** 効果 */
  readonly effect: string;
}

/** 所持品の表の 1 行。値は書かれたまま */
export interface Ar2eItem {
  /** 名称 */
  readonly name: string;
  /** 重量 */
  readonly weight: string;
  /** 価格 */
  readonly price: string;
  /** 効果・備考など */
  readonly notes: string;
}

/** 携行品・所持品。値は書かれたまま */
export interface Ar2eBelongings {
  /** 所持金 */
  readonly money: string;
  /** 携行品・所持品に書かれた内容 */
  readonly content: string;
  /** 所持品の表の全部の行（シートの順） */
  readonly items: readonly Ar2eItem[];
}

/** 誓約の表の 1 行。値は書かれたまま */
export interface Ar2eGeis {
  readonly name: string;
  /** 成長点 */
  readonly growth: string;
  /** 恩恵・束縛など */
  readonly note: string;
}

/** コネクションの表の 1 行。値は書かれたまま */
export interface Ar2eConnection {
  /** 相手の名前 */
  readonly name: string;
  /** 関係 */
  readonly relation: string;
  /** 備考 */
  readonly note: string;
}

/** プロフィール。種族のほかの値は書かれたまま */
export interface Ar2eProfile {
  /** PL */
  readonly player: string;
  /** CL */
  readonly level: string;
  /** 種族の名前 */
  readonly race: string;
  readonly gender: string;
  readonly age: string;
  readonly mainClass: string;
  readonly supportClass: string;
  /** 称号クラス */
  readonly titleClass: string;
  /** 所属ギルド */
  readonly guild: string;
  /** 容姿・経歴・その他メモ */
  readonly note: string;
}

/** アリアンロッド2E のキャラクター */
export interface Ar2eCharacter {
  readonly resources: Ar2eResources;
  readonly abilities: Readonly<Record<Ar2eAbilityId, Ar2eAbilityScore>>;
  readonly checks: Readonly<Record<Ar2eCheckId, Ar2eCheckScore>>;
  readonly battle: Ar2eBattle;
  readonly hands: Ar2eHands;
  readonly handedness: Ar2eHandedness;
  /** 装備の表の、行ごとの欄の値 */
  readonly equipment: Readonly<Record<Ar2eEquipmentRowId, Ar2eEquipmentRow>>;
  /** スキルの表の全部の行（シートの順） */
  readonly skills: readonly Ar2eSkill[];
  readonly belongings: Ar2eBelongings;
  /** 誓約の表の全部の行（シートの順） */
  readonly geises: readonly Ar2eGeis[];
  /** コネクションの表の全部の行（シートの順） */
  readonly connections: readonly Ar2eConnection[];
  readonly profile: Ar2eProfile;
  /** シートのアドレス。ないときは空の文字 */
  readonly sheetUrl: string;
}
