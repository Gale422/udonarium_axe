/**
 * サタスペの参照の名前。
 *
 * 欄・パレット・計算の欄の式・パレットの変数の間の約束。決まった項目の名前、パレットの変数の名前、
 * 武器の表の名前と、武器の表の行と、セルまでの見出しの道を決める。
 * 欄の見た目と、パレットの文面は持たない。
 */
import { distinctPathNamesOf, referableNameOf, singleLineTextOf } from '@axe/domain/character/import/axe-notation';
import {
  SATASUPE_ENVIRONMENT_NAMES,
  SATASUPE_GIFT_NAMES,
  SATASUPE_POWER_NAMES,
  SatasupeEnvironmentId,
  SatasupeGiftId,
  SatasupePowerId,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-catalog';
import { SatasupeWeapon } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';

/** 能力値（環境値・天分値・戦闘値と戦闘力）の項目の名前。ルールの名前と同じにする */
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
} as const;

/** 重傷で減るダイス数を表す、パレットの変数の名前 */
export const WOUND_VARIABLE_NAME = '重傷';

/** 武器の欄（表）の名前 */
export const WEAPON_SECTION_NAME = '武器';

/** 武器の表の行 */
export interface WeaponRow {
  /** 行に並べる武器（名称と値が同じ武器のうち、シートで最初のもの） */
  readonly weapon: SatasupeWeapon;
  /** 行の名前 */
  readonly rowName: string;
}

/**
 * 武器の表の行を決める。名称の改行を半角の空白にし、全角の英数字と記号を半角にした名前（前後の空白を除いて比べる）と、
 * 命中・ダメージ・射程・特殊機能の書かれた値が、全部同じ武器を 1 行にまとめ、最初のものの順に並べる。
 * 行の名前は、見出しをたどる参照で 1 つずつ読める名前にする（前の行と同じ名前には番号を付ける）。
 *
 * @param weapons 武器（シートの順）
 * @returns 武器の表の行
 */
export function weaponRowsOf(weapons: readonly SatasupeWeapon[]): readonly WeaponRow[] {
  const rows = new Map<string, WeaponRow>();
  for (const weapon of weapons) {
    // パレットの行が、見出しをたどる参照で表のセルを読み、パレットは改行で行を分けるため
    const rowName = referableNameOf(singleLineTextOf(weapon.name));
    const key = JSON.stringify([rowName.trim(), weapon.accuracy, weapon.damage, weapon.range, weapon.notes]);
    if (!rows.has(key)) rows.set(key, { weapon, rowName });
  }
  const unique = [...rows.values()];
  const rowNames = distinctPathNamesOf(unique.map((row) => row.rowName));
  return unique.map((row, index) => ({ weapon: row.weapon, rowName: rowNames[index] }));
}

/**
 * 武器の表のセルまでの、見出しの道を作る。
 *
 * @param rowName 武器の行の名前
 * @param column 列の名前（決まった項目の名前）
 * @returns 外側の見出しからセルまでの名前の並び
 */
export function weaponCellPath(rowName: string, column: string): readonly string[] {
  return [WEAPON_SECTION_NAME, rowName, column];
}
