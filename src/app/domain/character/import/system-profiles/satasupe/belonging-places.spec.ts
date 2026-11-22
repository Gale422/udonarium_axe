// 物の置き場の単体テスト。
// サタスペのキャラクターの持ち物を、置き場所ごとの枠の数と置く物の並びにまとめる処理を確かめる。
import {
  planBelongings,
  SatasupeBelonging,
  SatasupeBelongingPlace,
} from '@axe/domain/character/import/system-profiles/satasupe/belonging-places';
import { satasupeCharacterOf, satasupeSheet } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { SheetChange, withValueAt } from '@axe/testing/sheet-import/sheet-changes';

/**
 * 架空のシートに変える道具をかけて、物の置き場を決める。
 *
 * @param changes 変える道具
 * @returns 物の置き場
 */
const plan = (...changes: SheetChange[]) => planBelongings(satasupeCharacterOf(satasupeSheet(...changes)));

/**
 * 置く物の名前を、種類の印を付けて並べる。
 *
 * @param place 置き場所
 * @returns 「武器:名前」などの並び
 */
const namesOf = (place: SatasupeBelongingPlace) =>
  place.belongings.map((belonging: SatasupeBelonging) => {
    if (belonging.kind === 'weapon') return `武器:${belonging.weapon.name}`;
    if (belonging.kind === 'outfit') return `一般装備:${belonging.outfit.name}`;
    return `乗物:${belonging.vehicle.name}`;
  });

/**
 * 名前だけの武器か一般装備の行を作る。
 *
 * @param name 名前
 * @param place 保管
 * @returns 行
 */
const item = (name: string, place: string | null = null) => ({ place, name });

describe('サタスペの持ち物の枠（仕様書「サタスペの持ち物の枠」）', () => {
  it('置き場所ごとに、置く物を、武器 → 一般装備 → 乗物、それぞれシートの順に並べる', () => {
    const planned = plan();
    expect(namesOf(planned.worn)).toEqual([
      '武器:架空の拳銃',
      '武器:架空のバット',
      '一般装備:架空の携帯電話',
      '乗物:架空のスクーター',
    ]);
    expect(planned.vehicles.map(({ place }) => namesOf(place))).toEqual([['一般装備:架空の寝袋']]);
    expect(namesOf(planned.hideout)).toEqual(['武器:架空の猟銃', '一般装備:架空の金庫']);
  });

  it('上限は、身に着けている物が装備限界、乗物がその乗物の荷物、アジトが 10', () => {
    const planned = plan();
    expect(planned.worn.slotCount).toBe(7);
    expect(planned.vehicles[0].place.slotCount).toBe(2);
    expect(planned.hideout.slotCount).toBe(10);
  });

  it.each([
    ['1 少ない', '1', 2],
    ['同じ', '2', 2],
    ['1 多い', '3', 3],
    ['読めない', 'x', 2],
    ['ない', null, 2],
    ['大きい（数えられる最大の 100）', '100', 100],
    ['大きい（数えない 101。0 として数える）', '101', 2],
    ['小数（0 として数える）', '2.5', 2],
    ['負の数（0 として数える）', '-1', 2],
    ['0', '0', 2],
  ])('枠の数は、上限と置く物の数の大きいほう（装備限界が置く物の数 2 より %s）', (_case, limit, expected) => {
    const planned = plan(
      withValueAt('outfitstotal.limit', limit),
      withValueAt('weapons', [item('架空の銃'), item('架空の刀')]),
      withValueAt('outfits', []),
      withValueAt('vehicles', [])
    );
    expect(planned.worn.slotCount).toBe(expected);
  });

  it.each([
    ['9 個', 9, 10],
    ['10 個', 10, 10],
    ['11 個', 11, 11],
  ])('アジトに置く物が %s なら、枠の数は %i', (_case, count, expected) => {
    const outfits = Array.from({ length: count }, (_, index) => item(`架空の物${index}`, 'アジト'));
    expect(plan(withValueAt('outfits', outfits), withValueAt('weapons', [])).hideout.slotCount).toBe(expected);
  });

  it('置き場所が乗物の物は、最初の乗物に置き、2 つ目より後の乗物には置かない', () => {
    const planned = plan(
      withValueAt('vehicles', [
        { name: '架空の車', burden: '4' },
        { name: '架空の船', burden: '１０' },
      ]),
      withValueAt('weapons', [item('架空の銃', '乗物')])
    );
    expect(planned.vehicles.map(({ vehicle, place }) => [vehicle.name, place.slotCount, namesOf(place)])).toEqual([
      ['架空の車', 4, ['武器:架空の銃', '一般装備:架空の寝袋']],
      ['架空の船', 10, []],
    ]);
  });

  it('乗物がひとつもなければ、置き場所が乗物の物は、身に着けている物にする', () => {
    const planned = plan(withValueAt('vehicles', []));
    expect(planned.vehicles).toEqual([]);
    expect(namesOf(planned.worn)).toEqual([
      '武器:架空の拳銃',
      '武器:架空のバット',
      '一般装備:架空の携帯電話',
      '一般装備:架空の寝袋',
    ]);
  });

  it('荷物が読めない乗物の上限は 0 として数え、枠の数は置く物の数になる', () => {
    const planned = plan(withValueAt('vehicles', [{ name: '架空の車', burden: null }]));
    expect(planned.vehicles[0].place.slotCount).toBe(1);
  });
});
