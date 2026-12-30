/** サタスペの持ち物と、持ち物を置く枠 */
import { isIntegerNumber } from '@axe/domain/character/import/decimal-number';
import type {
  SatasupeOutfit,
  SatasupeVehicle,
  SatasupeWeapon,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';

/** 置き場所ごとの枠の値。持ち物を置いた枠は持ち物の名称、置いていない枠は空の文字 */
interface SatasupeSlots {
  /** 身に着けている */
  readonly worn: readonly string[];
  /** 乗物ごとの荷物。乗物と同じ順 */
  readonly cargo: readonly (readonly string[])[];
  /** アジト */
  readonly hideout: readonly string[];
}

/**
 * 値の改行を半角の空白にする。
 * @param value 値
 * @returns 改行のない値
 */
export function singleLineOf(value: string): string {
  return value.replace(/\r\n|[\r\n]/g, ' ');
}

/**
 * 表の行から名称のある行だけを取り出し、名称の改行を半角の空白にする。
 * @param rows 表の行
 * @returns 名称のある行
 */
export function belongingsOf<Row extends { readonly name: string }>(rows: readonly Row[]): Row[] {
  return rows.filter((row) => row.name !== '').map((row) => ({ ...row, name: singleLineOf(row.name) }));
}

/**
 * 持ち物を保管の置き場所の枠に置く。乗物は「身に着けている」に置く。
 * @param weapons 武器
 * @param outfits 一般装備
 * @param vehicles 乗物
 * @param equipmentLimit 装備限界
 * @returns 置き場所ごとの枠の値
 */
export function satasupeSlotsOf(
  weapons: readonly SatasupeWeapon[],
  outfits: readonly SatasupeOutfit[],
  vehicles: readonly SatasupeVehicle[],
  equipmentLimit: string
): SatasupeSlots {
  const items = [...weapons, ...outfits];
  const inHideout = items.filter((item) => item.storage === 'アジト');
  const inCargo = vehicles.length > 0 ? items.filter((item) => item.storage === '乗物') : [];
  const worn = items.filter((item) => !inHideout.includes(item) && !inCargo.includes(item));
  return {
    worn: slotsWithin(equipmentLimit, [...worn, ...vehicles]),
    cargo: vehicles.map((vehicle, index) => slotsWithin(vehicle.burden, index === 0 ? inCargo : [])),
    hideout: slotsWithin('10', inHideout),
  };
}

/**
 * 持ち物の名称の後ろに、上限の数になるまで空の枠を並べる。
 * @param limit 上限。0 以上の整数でなければ 0 とみなす
 * @param items 置く持ち物
 * @returns 枠の値
 */
function slotsWithin(limit: string, items: readonly { readonly name: string }[]): string[] {
  const emptyCount = (isIntegerNumber(limit) ? Number(limit) : 0) - items.length;
  return [...items.map((item) => item.name), ...Array.from({ length: Math.max(emptyCount, 0) }, () => '')];
}
