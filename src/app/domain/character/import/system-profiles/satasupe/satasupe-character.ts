/** サタスペのキャラクターが持つ値 */

/** 環境値の名前 */
export const SATASUPE_ENVIRONMENTS = ['犯罪', '生活', '恋愛', '教養', '戦闘'] as const;

/** 天分値の名前 */
export const SATASUPE_GIFTS = ['肉体', '精神'] as const;

/** 戦闘力の見出しの値の名前 */
export const SATASUPE_POWERS = ['戦闘力', '反応力', '攻撃力', '破壊力'] as const;

/** 状態の名前 */
export const SATASUPE_CONDITIONS = ['トラウマ', '中毒', 'トリコ', 'SAN', 'クトゥルフ神話知識'] as const;

/** プロフィールの名前。趣味とメモは別に持つ */
export const SATASUPE_PROFILE_ITEMS = [
  'カナ',
  'プレイヤー',
  'チーム',
  '表の顔',
  '盟約',
  '階級',
  '故郷',
  '性別',
  '年齢',
  '外見',
  '好きなもの',
  '嫌いなもの',
  '好みのタイプ',
  '好きな映画',
  '言語',
] as const;

/** 名前ごとの値 */
type ValuesOf<Names extends readonly string[]> = Readonly<Record<Names[number], string>>;

/** 武器の表の行 */
export interface SatasupeWeapon {
  /** 保管 */
  readonly storage: string;
  readonly name: string;
  /** 命中 */
  readonly accuracy: string;
  readonly damage: string;
  readonly range: string;
  /** 特殊機能 */
  readonly notes: string;
}

/** 一般装備の表の行 */
export interface SatasupeOutfit {
  /** 保管 */
  readonly storage: string;
  readonly name: string;
}

/** 乗物の表の行 */
export interface SatasupeVehicle {
  readonly name: string;
  readonly speed: string;
  /** 車体 */
  readonly frame: string;
  /** 荷物 */
  readonly burden: string;
  /** 特殊機能 */
  readonly notes: string;
}

/** 異能か代償 */
export interface SatasupeKarmaPart {
  readonly name: string;
  readonly use: string;
  readonly target: string;
  /** 判定 */
  readonly check: string;
  readonly effect: string;
}

/** カルマの表の行 */
export interface SatasupeKarma {
  readonly name: string;
  /** 異能 */
  readonly talent: SatasupeKarmaPart;
  /** 代償 */
  readonly price: SatasupeKarmaPart;
}

/** サタスペのキャラクター。表はどれもシートの順に全部の行を持つ */
export interface SatasupeCharacter {
  readonly environments: ValuesOf<typeof SATASUPE_ENVIRONMENTS>;
  readonly gifts: ValuesOf<typeof SATASUPE_GIFTS>;
  readonly powers: ValuesOf<typeof SATASUPE_POWERS>;
  /** 性業値 */
  readonly emotion: string;
  readonly conditions: ValuesOf<typeof SATASUPE_CONDITIONS>;
  /** アジトの場所と快適度とセキュリティ */
  readonly hideout: { readonly place: string; readonly comfort: string; readonly security: string };
  /** 装備限界 */
  readonly equipmentLimit: string;
  readonly weapons: readonly SatasupeWeapon[];
  readonly outfits: readonly SatasupeOutfit[];
  readonly vehicles: readonly SatasupeVehicle[];
  readonly karmas: readonly SatasupeKarma[];
  /** 趣味の名前。表にない趣味は空の文字 */
  readonly hobbies: readonly string[];
  readonly profile: ValuesOf<typeof SATASUPE_PROFILE_ITEMS>;
  readonly memo: string;
  readonly sheetUrl: string;
}
