/**
 * サタスペのキャラクター。
 *
 * ルールの言葉で見たキャラクター。能力値、状態、アジト、装備限界、武器と一般装備と乗物とカルマの表の行、
 * 趣味の名前、プロフィール、シートのアドレスを持つ。値は取り込む値の文字で持ち、表は全部の行を持つ。
 * 名前と発言の色と、状態値のマスの印と、サイトの項目名とアックスの名前は持たない。
 */
import type {
  SatasupeEnvironmentId,
  SatasupeGiftId,
  SatasupePowerId,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-catalog';

/** 武器の表の行。値は書かれたまま */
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

/** 一般装備の表の行。値は書かれたまま */
export interface SatasupeOutfit {
  /** 保管 */
  readonly storage: string;
  readonly name: string;
}

/** 乗物の表の行。値は書かれたまま */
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

/** アジト。値は書かれたまま */
export interface SatasupeHideout {
  /** 場所 */
  readonly place: string;
  /** 快適度 */
  readonly comfort: string;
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
  /** 環境値 */
  readonly environments: Readonly<Record<SatasupeEnvironmentId, string>>;
  /** 天分値 */
  readonly gifts: Readonly<Record<SatasupeGiftId, string>>;
  /** 戦闘力のグループの値 */
  readonly powers: Readonly<Record<SatasupePowerId, string>>;
  /** 性業値 */
  readonly emotion: string;
  readonly conditions: SatasupeConditions;
  readonly hideout: SatasupeHideout;
  /** 装備限界 */
  readonly equipmentLimit: string;
  /** 武器の表の全部の行（シートの順） */
  readonly weapons: readonly SatasupeWeapon[];
  /** 一般装備の表の全部の行（シートの順） */
  readonly outfits: readonly SatasupeOutfit[];
  /** 乗物の表の全部の行（シートの順） */
  readonly vehicles: readonly SatasupeVehicle[];
  /** カルマの表の全部の行（シートの順） */
  readonly karmas: readonly SatasupeKarma[];
  /** 習得した趣味の名前（倉庫のデータの順）。表にない番号の趣味は空の文字 */
  readonly hobbies: readonly string[];
  readonly profile: SatasupeProfile;
  /** シートのアドレス。ないときは空の文字 */
  readonly sheetUrl: string;
}
