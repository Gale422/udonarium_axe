/** アリアンロッド2E のキャラクターが持つ値 */

/** 能力値の名前 */
export const AR2E_ABILITIES = ['筋力', '器用', '敏捷', '知力', '感知', '精神', '幸運'] as const;

export type Ar2eAbility = (typeof AR2E_ABILITIES)[number];

/** 特殊な判定の名前 */
export const AR2E_SPECIAL_CHECKS = [
  'トラップ探知',
  'トラップ解除',
  '危険感知',
  'エネミー識別',
  'アイテム鑑定',
  '魔術判定',
  '呪歌判定',
  '錬金術判定',
] as const;

export type Ar2eSpecialCheck = (typeof AR2E_SPECIAL_CHECKS)[number];

/** 装備の「CL」を含む値をつなぐ項目 */
type Ar2eClField = '攻撃力' | '右手攻撃力' | '左手攻撃力' | '物理防御力' | '魔法防御力';

/** 右手と左手の合計の仕方 */
export type Ar2eHandedness = '合計しない' | '両手を合計' | '命中のみ合計' | '全部表示';

/** 判定のダイス数と固定値 */
export interface Ar2eCheckScore {
  /** ダイス数 */
  readonly dice: string;
  /** 固定値 */
  readonly modifier: string;
}

/** 命中か攻撃力の、ダイス数と、合計と、手ごとの値 */
interface Ar2eHandedScore {
  readonly dice: string;
  readonly total: string;
  readonly right: string;
  readonly left: string;
}

/** 手に持つもの */
export interface Ar2eHand {
  readonly name: string;
  /** 種別 */
  readonly type: string;
  /** その手の品の攻撃力の欄の値。戦闘の値の合計ではない */
  readonly attack: string;
}

/** 右手と左手に持つもの */
export type Ar2eHands = Readonly<Record<'右手' | '左手', Ar2eHand>>;

/** スキルの表の行 */
export interface Ar2eSkill {
  readonly name: string;
  /** 取得元 */
  readonly source: string;
  /** 分類 */
  readonly category: string;
  readonly level: string;
  readonly timing: string;
  /** 判定 */
  readonly check: string;
  readonly target: string;
  readonly range: string;
  readonly cost: string;
  /** 使用条件 */
  readonly requirement: string;
  readonly effect: string;
}

/** 所持品の表の行 */
interface Ar2eItem {
  readonly name: string;
  readonly weight: string;
  readonly price: string;
  /** 効果・備考など */
  readonly notes: string;
}

/** アリアンロッド2E のキャラクター。表はどれもシートの順に全部の行を持つ */
export interface Ar2eCharacter {
  readonly resources: {
    readonly hp: string;
    readonly mp: string;
    readonly fate: string;
    /** フェイト使用上限 */
    readonly fateLimit: string;
  };
  /** 基本値と、能力値 */
  readonly abilities: Readonly<Record<Ar2eAbility, { readonly base: string; readonly bonus: string }>>;
  readonly abilityChecks: Readonly<Record<Ar2eAbility, Ar2eCheckScore>>;
  readonly specialChecks: Readonly<Record<Ar2eSpecialCheck, Ar2eCheckScore>>;
  readonly battle: {
    readonly accuracy: Ar2eHandedScore;
    readonly attack: Ar2eHandedScore;
    readonly evasion: Ar2eCheckScore;
    readonly physicalDefense: string;
    readonly magicalDefense: string;
    /** 行動値 */
    readonly initiative: string;
    /** 移動力 */
    readonly movement: string;
  };
  readonly hands: Ar2eHands;
  readonly handedness: Ar2eHandedness;
  /** 項目ごとの、合計の後ろにつなぐ、装備の「CL」を含む値。シートの値のまま、つなぐ順に並べる */
  readonly clValues: Readonly<Record<Ar2eClField, readonly string[]>>;
  readonly skills: readonly Ar2eSkill[];
  readonly belongings: {
    /** 所持金 */
    readonly money: string;
    /** 携行品・所持品に書かれた内容 */
    readonly content: string;
    readonly items: readonly Ar2eItem[];
  };
  /** 誓約の名前と、成長点と、恩恵・束縛など */
  readonly geises: readonly { readonly name: string; readonly growth: string; readonly note: string }[];
  /** コネクションの相手の名前と、関係と、備考 */
  readonly connections: readonly { readonly name: string; readonly relation: string; readonly note: string }[];
  readonly profile: {
    /** PL */
    readonly player: string;
    /** CL */
    readonly level: string;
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
  };
  readonly sheetUrl: string;
}
