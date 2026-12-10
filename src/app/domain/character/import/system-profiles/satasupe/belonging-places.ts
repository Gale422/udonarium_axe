/**
 * サタスペの持ち物の配置。
 *
 * 持ち物を置き場所（身に着けているとアジトと乗物の持ち物ごとの荷物）の枠に置き、置き場所ごとの枠の値の並びにする。
 * 保管が「アジト」の持ち物はアジトに、「乗物」の持ち物は乗物があれば最初の乗物の荷物に置き、ほかの持ち物と乗物は
 * 身に着けているに置く。枠の値は置いた持ち物の名称で、枠の数は上限と置いた持ち物の数の大きいほう。
 * アックスの名前は持たない。
 */
import { isIntegerNumber } from '@axe/domain/character/import/sheet-number';
import type { SatasupeBelongings } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-belongings';
import { SATASUPE_HIDEOUT_CAPACITY } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-catalog';

/** 持ち物をアジトに置く保管の値 */
const HIDEOUT_STORAGE = 'アジト';

/** 持ち物を乗物の荷物に置く保管の値 */
const VEHICLE_STORAGE = '乗物';

/** 武器と一般装備の置き場所。身に着けている、最初の乗物の荷物、アジト */
type ItemPlace = 'worn' | 'cargo' | 'hideout';

/** 持ち物の配置。置き場所ごとの枠の値の並び。持ち物を置いていない枠の値は空の文字 */
export interface SatasupeBelongingPlacement {
  /** 身に着けているの枠の値 */
  readonly worn: readonly string[];
  /** 乗物の持ち物ごとの荷物の枠の値。乗物の持ち物の並びと同じ数と順 */
  readonly cargo: readonly (readonly string[])[];
  /** アジトの枠の値 */
  readonly hideout: readonly string[];
}

/**
 * 持ち物を置き場所の枠に置く。置き場所ごとに、武器と一般装備と乗物の順に置いた持ち物の名称を並べ、
 * その後ろに上限まで空の文字を並べる。上限が 0 以上の整数でなければ 0 とみなす。
 *
 * @param belongings 持ち物
 * @param equipmentLimit 装備限界の取り込む値
 * @returns 持ち物の配置
 */
export function satasupeBelongingPlacementOf(
  belongings: SatasupeBelongings,
  equipmentLimit: string
): SatasupeBelongingPlacement {
  const hasVehicle = belongings.vehicles.length > 0;
  const items = [...belongings.weapons, ...belongings.outfits];
  const namesAt = (place: ItemPlace): string[] =>
    items.filter((item) => storageOf(item.row.storage, hasVehicle) === place).map((item) => item.name);
  const vehicleNames = belongings.vehicles.map((vehicle) => vehicle.name);
  return {
    worn: slotValuesOf(slotLimitOf(equipmentLimit), [...namesAt('worn'), ...vehicleNames]),
    // 保管が乗物の持ち物は、最初の乗物の荷物に置く
    cargo: belongings.vehicles.map((vehicle, index) =>
      slotValuesOf(slotLimitOf(vehicle.row.burden), index === 0 ? namesAt('cargo') : [])
    ),
    hideout: slotValuesOf(SATASUPE_HIDEOUT_CAPACITY, namesAt('hideout')),
  };
}

/**
 * 保管の値から、武器と一般装備の置き場所を決める。
 *
 * @param storage 保管の取り込む値
 * @param hasVehicle 乗物の持ち物があるか
 * @returns 保管が「アジト」ならアジト、「乗物」で乗物があれば乗物の荷物、ほかは身に着けている
 */
function storageOf(storage: string, hasVehicle: boolean): ItemPlace {
  if (storage === HIDEOUT_STORAGE) return 'hideout';
  if (storage === VEHICLE_STORAGE && hasVehicle) return 'cargo';
  return 'worn';
}

/**
 * 上限の値から、枠の数の上限を決める。
 *
 * @param limit 上限の取り込む値
 * @returns 0 以上の整数ならその数。ほかは 0
 */
function slotLimitOf(limit: string): number {
  return isIntegerNumber(limit) && Number(limit) >= 0 ? Number(limit) : 0;
}

/**
 * 置き場所の枠の値を並べる。名称の並びの後ろに上限まで空の文字を足す。
 *
 * @param limit 枠の数の上限
 * @param names 置いた持ち物の名称（枠の順）
 * @returns 枠の値の並び。数は上限と名称の数の大きいほう
 */
function slotValuesOf(limit: number, names: readonly string[]): string[] {
  const values = [...names];
  while (values.length < limit) values.push('');
  return values;
}
