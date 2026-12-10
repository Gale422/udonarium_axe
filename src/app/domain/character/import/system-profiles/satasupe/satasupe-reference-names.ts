/**
 * サタスペの参照の名前。
 *
 * ゲームデータとパレットと計算の欄の式とパレットの変数の間の約束。決まった項目の名前、パレットの変数の名前、
 * 武器のセクションの名前と、武器のグループの名前を決める。ゲームデータの見た目とパレットの文面は持たない。
 */
import { numberedNamesOf } from '@axe/domain/character/import/sheet-import-name-numbers';
import {
  SATASUPE_ENVIRONMENT_NAMES,
  SATASUPE_GIFT_NAMES,
  SATASUPE_POWER_NAMES,
  type SatasupeEnvironmentId,
  type SatasupeGiftId,
  type SatasupePowerId,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-catalog';
import type { SatasupeMergedWeapon } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-merged-weapons';

/** 能力値（環境値・天分値・戦闘力）の項目の名前。ルールの名前と同じにする */
export const SATASUPE_ABILITY_FIELD_NAMES: Readonly<
  Record<SatasupeEnvironmentId | SatasupeGiftId | SatasupePowerId, string>
> = { ...SATASUPE_ENVIRONMENT_NAMES, ...SATASUPE_GIFT_NAMES, ...SATASUPE_POWER_NAMES };

/** 決まった項目の名前のうち、能力値のほかのもの */
export const SATASUPE_FIELD_NAMES = {
  bodyPoints: '肉体点',
  mentalPoints: '精神点',
  wallet: 'サイフ',
  bodyWound: '肉体重傷',
  mentalWound: '精神重傷',
  emotion: '性業値',
  fumble: 'ファンブル率',
  equipmentLimit: '装備限界',
  item: 'アイテム',
  vehicleSpeed: 'スピード',
  vehicleFrame: '車体',
  vehicleBurden: '荷物',
  vehicleNotes: '特殊機能',
  hideoutPlace: '場所',
  comfort: '快適度',
  security: 'セキュリティ',
  weaponAccuracy: '命中',
  weaponDamage: 'ダメージ',
  weaponRange: '射程',
  weaponCritical: '必殺',
  weaponNotes: '特殊機能',
  talent: '異能',
  price: '代償',
  trauma: 'トラウマ',
  addiction: '中毒',
  prisoner: 'トリコ',
  san: 'SAN',
  cthulhu: 'クトゥルフ神話知識',
  kana: 'カナ',
  player: 'プレイヤー',
  team: 'チーム',
  surface: '表の顔',
  alliance: '盟約',
  hierarchy: '階級',
  homeland: '故郷',
  sex: '性別',
  age: '年齢',
  style: '外見',
  likes: '好きなもの',
  dislikes: '嫌いなもの',
  favorites: '好みのタイプ',
  movie: '好きな映画',
  languages: '言語',
  hobbies: '趣味',
  memo: 'メモ',
  sheetUrl: '参照元',
} as const;

/** 重傷で減るダイス数を表す、パレットの変数の名前 */
export const WOUND_VARIABLE_NAME = '重傷';

/** 武器のセクションの名前 */
export const WEAPON_SECTION_NAME = '武器';

/**
 * まとめた武器の並びから武器のグループの名前を決める。まとめた武器の名称の並びに名前の番号を付ける。
 *
 * @param weapons まとめた武器の並び
 * @returns 武器のグループの名前の並び。渡した並びと同じ数と順
 */
export function satasupeWeaponGroupNamesOf(weapons: readonly SatasupeMergedWeapon[]): string[] {
  return numberedNamesOf(weapons.map((weapon) => weapon.name));
}
