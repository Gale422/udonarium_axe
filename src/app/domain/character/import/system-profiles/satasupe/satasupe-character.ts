/**
 * サタスペのキャラクター。
 *
 * ルールの言葉で見たキャラクター。肉体点・精神点・サイフの今の値と最大値、能力値、状態、持ち物と置き場所、武器の必殺値、
 * 乗物、アジト、カルマ、趣味、プロフィールを持つ。
 * 重傷は持たない。取り込んだ時点の値でなく、今の肉体点・精神点から決まるため。
 * サイトの項目名とアックスの名前は持たない。
 */
import {
  SatasupeEnvironmentId,
  SatasupeGiftId,
  SatasupePowerId,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-catalog';

/** 今の値と最大値のある値（肉体点、精神点、サイフ）。どちらも、分からないときは null */
export interface SatasupePoints {
  readonly current: number | null;
  readonly max: number | null;
}

/** 武器と一般装備の置き場所。身に着けている、乗物、アジト */
export type SatasupeItemPlace = 'worn' | 'vehicle' | 'hideout';

/** 武器。値は書かれたまま */
export interface SatasupeWeapon {
  readonly place: SatasupeItemPlace;
  readonly name: string;
  /** 命中 */
  readonly accuracy: string;
  readonly damage: string;
  readonly range: string;
  /** 特殊機能 */
  readonly notes: string;
  /** 必殺値。特殊機能に書かれていないときは null */
  readonly critical: number | null;
}

/** 一般装備。名称は書かれたまま */
export interface SatasupeOutfit {
  readonly place: SatasupeItemPlace;
  readonly name: string;
}

/** 乗物。値は書かれたまま */
export interface SatasupeVehicle {
  readonly name: string;
  readonly speed: string;
  /** 車体 */
  readonly frame: string;
  /** 荷物（書かれたまま） */
  readonly burden: string;
  /** 荷物を数として読んだ、積める物の数。読めないときは null */
  readonly capacity: number | null;
  /** 特殊機能 */
  readonly notes: string;
}

/** 異能か代償。値は書かれたまま */
export interface SatasupeKarmaPart {
  readonly name: string;
  readonly use: string;
  readonly target: string;
  /** 判定 */
  readonly check: string;
  readonly effect: string;
}

/** カルマ。カルマ名と、異能と代償 */
export interface SatasupeKarma {
  readonly name: string;
  /** 異能 */
  readonly talent: SatasupeKarmaPart;
  /** 代償 */
  readonly price: SatasupeKarmaPart;
}

/** 状態。値は書かれたまま */
export interface SatasupeConditions {
  readonly trauma: string;
  readonly addiction: string;
  /** トリコ */
  readonly prisoner: string;
  readonly san: string;
  /** クトゥルフ神話知識 */
  readonly cthulhu: string;
}

/** アジト */
export interface SatasupeHideout {
  /** 場所（書かれたまま） */
  readonly place: string;
  /** 快適度。読めないときは null */
  readonly comfort: number | null;
  readonly security: string;
}

/** プロフィール。値は書かれたまま */
export interface SatasupeProfile {
  readonly kana: string;
  readonly player: string;
  readonly team: string;
  /** 表の顔 */
  readonly surface: string;
  /** 盟約 */
  readonly alliance: string;
  /** 階級 */
  readonly hierarchy: string;
  /** 故郷 */
  readonly homeland: string;
  readonly sex: string;
  readonly age: string;
  /** 外見 */
  readonly style: string;
  readonly likes: string;
  readonly dislikes: string;
  /** 好みのタイプ */
  readonly favorites: string;
  /** 好きな映画 */
  readonly movie: string;
  readonly languages: string;
  readonly memo: string;
}

/** サタスペのキャラクター */
export interface SatasupeCharacter {
  readonly name: string;
  /** チャットの色（`#rgb` か `#rrggbb`）。ないときは空 */
  readonly color: string;
  /** 環境値。読めないときは null */
  readonly environments: Readonly<Record<SatasupeEnvironmentId, number | null>>;
  /** 天分値。読めないときは null */
  readonly gifts: Readonly<Record<SatasupeGiftId, number | null>>;
  /** 戦闘値と戦闘力。読めないときは null */
  readonly powers: Readonly<Record<SatasupePowerId, number | null>>;
  /** 性業値。読めないときは null */
  readonly emotion: number | null;
  readonly bodyPoints: SatasupePoints;
  readonly mentalPoints: SatasupePoints;
  readonly wallet: SatasupePoints;
  readonly conditions: SatasupeConditions;
  readonly hideout: SatasupeHideout;
  /** 装備限界。読めないときは null */
  readonly equipmentLimit: number | null;
  readonly weapons: readonly SatasupeWeapon[];
  readonly outfits: readonly SatasupeOutfit[];
  readonly vehicles: readonly SatasupeVehicle[];
  readonly karmas: readonly SatasupeKarma[];
  /** 習得した趣味の名前（シートの順） */
  readonly hobbies: readonly string[];
  readonly profile: SatasupeProfile;
}
