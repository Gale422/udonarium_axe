/**
 * 物の置き場。
 *
 * サタスペのキャラクターの持ち物を、置き場所（身に着けている・乗物ごと・アジト）ごとに、
 * 枠の数と、そこに置く物の並びにまとめる。どの乗物かが分からない物は、最初の乗物に置く。
 * 枠の名前と文字、欄の名前は持たない。
 */
import { SATASUPE_HIDEOUT_CAPACITY } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-catalog';
import {
  SatasupeCharacter,
  SatasupeItemPlace,
  SatasupeOutfit,
  SatasupeVehicle,
  SatasupeWeapon,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';

/** 枠の数として数える上限の最大 */
const SLOT_LIMIT_MAX = 100;

/** 置き場所に置く物 */
export type SatasupeBelonging =
  | { readonly kind: 'weapon'; readonly weapon: SatasupeWeapon }
  | { readonly kind: 'outfit'; readonly outfit: SatasupeOutfit }
  | { readonly kind: 'vehicle'; readonly vehicle: SatasupeVehicle };

/** 1 つの置き場所の、枠の数と、置く物の並び */
export interface SatasupeBelongingPlace {
  /** 枠の数。上限と、置く物の数の大きいほう */
  readonly slotCount: number;
  /** 置く物（武器 → 一般装備 → 乗物。それぞれシートの順） */
  readonly belongings: readonly SatasupeBelonging[];
}

/** 乗物と、その乗物の置き場所 */
export interface SatasupeVehiclePlace {
  readonly vehicle: SatasupeVehicle;
  readonly place: SatasupeBelongingPlace;
}

/** キャラクターの物の置き場 */
export interface SatasupeBelongingPlan {
  readonly worn: SatasupeBelongingPlace;
  /** 乗物ごとの置き場所（シートの順） */
  readonly vehicles: readonly SatasupeVehiclePlace[];
  readonly hideout: SatasupeBelongingPlace;
}

/**
 * キャラクターの持ち物を、置き場所ごとにまとめる。
 *
 * - 身に着けている: 置き場所が身に着けているの武器と一般装備と、すべての乗物。上限は装備限界
 * - 最初の乗物: 置き場所が乗物の武器と一般装備。乗物がひとつもなければ、それらは身に着けている物にする
 * - 乗物ごと: 上限はその乗物の積める物の数
 * - アジト: 置き場所がアジトの武器と一般装備。上限はアジトに置ける数
 * - 0〜100 の整数でない上限（分からない、小数、負の数、100 より大きい数）は 0 として数える
 *
 * @param character サタスペのキャラクター
 * @returns 物の置き場
 */
export function planBelongings(character: SatasupeCharacter): SatasupeBelongingPlan {
  const { weapons, outfits, vehicles } = character;
  // シートは、どの乗物に置いたかを持たないので、最初の乗物に置く。乗物がなければ、置く乗物がない
  const placeOf = (place: SatasupeItemPlace): SatasupeItemPlace =>
    place === 'vehicle' && vehicles.length === 0 ? 'worn' : place;
  const itemsAt = (place: SatasupeItemPlace): SatasupeBelonging[] => [
    ...weapons
      .filter((weapon) => placeOf(weapon.place) === place)
      .map((weapon) => ({ kind: 'weapon' as const, weapon })),
    ...outfits
      .filter((outfit) => placeOf(outfit.place) === place)
      .map((outfit) => ({ kind: 'outfit' as const, outfit })),
  ];
  const carried = itemsAt('vehicle');
  return {
    worn: placeWith(character.equipmentLimit, [
      ...itemsAt('worn'),
      ...vehicles.map((vehicle) => ({ kind: 'vehicle' as const, vehicle })),
    ]),
    vehicles: vehicles.map((vehicle, index) => ({
      vehicle,
      place: placeWith(vehicle.capacity, index === 0 ? carried : []),
    })),
    hideout: placeWith(SATASUPE_HIDEOUT_CAPACITY, itemsAt('hideout')),
  };
}

/**
 * 上限と置く物から、置き場所を作る。枠の数は、上限と置く物の数の大きいほう。
 *
 * @param limit 上限。0〜100 の整数でないとき（null、小数、負の数、100 より大きい数）は、0 として数える
 * @param belongings 置く物
 * @returns 置き場所
 */
function placeWith(limit: number | null, belongings: readonly SatasupeBelonging[]): SatasupeBelongingPlace {
  // 荷物は自由に書ける欄なので、大きな数が書かれても、枠を作りすぎて取り込みが止まらないようにする
  const counted = limit !== null && Number.isInteger(limit) && limit >= 0 && limit <= SLOT_LIMIT_MAX ? limit : 0;
  return { slotCount: Math.max(counted, belongings.length), belongings };
}
