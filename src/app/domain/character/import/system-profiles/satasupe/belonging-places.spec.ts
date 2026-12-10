// サタスペの持ち物の配置の単体テスト。
// 持ち物を置き場所ごとの枠に置き、置き場所ごとの枠の値の並びにする処理を確かめる。
import {
  type SatasupeBelongingPlacement,
  satasupeBelongingPlacementOf,
} from '@axe/domain/character/import/system-profiles/satasupe/belonging-places';
import type {
  SatasupeBelonging,
  SatasupeBelongings,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-belongings';
import type {
  SatasupeOutfit,
  SatasupeVehicle,
  SatasupeWeapon,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';

/** 組。期待値と、確かめる関数か下準備の関数へ渡す引数の並び */
interface Case<Expected, Params extends unknown[]> {
  readonly expected: Expected;
  readonly params: Params;
}

/** 名前の付いた組 */
interface NamedCase<Expected, Params extends unknown[]> extends Case<Expected, Params> {
  /** テストの名前に出す組の名前 */
  readonly name: string;
}

/** 持ち物の配置の関数へ渡す引数の並び */
type PlacementParams = Parameters<typeof satasupeBelongingPlacementOf>;

/**
 * 武器の持ち物を作る。表の行の名称は持ち物の名称と同じにし、保管のほかの値は決まった値にする。
 *
 * @param name 名称
 * @param storage 保管
 * @returns 武器の持ち物
 */
const weapon = (name: string, storage = ''): SatasupeBelonging<SatasupeWeapon> => ({
  name,
  row: { storage, name, accuracy: '7', damage: '+1', range: '射撃', notes: '' },
});

/**
 * 一般装備の持ち物を作る。表の行の名称は持ち物の名称と同じにする。
 *
 * @param name 名称
 * @param storage 保管
 * @returns 一般装備の持ち物
 */
const outfit = (name: string, storage = ''): SatasupeBelonging<SatasupeOutfit> => ({ name, row: { storage, name } });

/**
 * 乗物の持ち物を作る。表の行の名称は持ち物の名称と同じにし、荷物のほかの値は決まった値にする。
 *
 * @param name 名称
 * @param burden 荷物
 * @returns 乗物の持ち物
 */
const vehicle = (name: string, burden = '0'): SatasupeBelonging<SatasupeVehicle> => ({
  name,
  row: { name, speed: '3', frame: '1', burden, notes: '' },
});

/**
 * 種類ごとの持ち物を作る。
 *
 * @param belongings 種類ごとの持ち物（渡さない種類は持ち物なし）
 * @returns 種類ごとの持ち物
 */
const belongingsOf = (belongings: Partial<SatasupeBelongings>): SatasupeBelongings => ({
  weapons: [],
  outfits: [],
  vehicles: [],
  ...belongings,
});

/**
 * 持ち物を置いていない枠の値を並べる。
 *
 * @param count 枠の数
 * @returns 空の文字の並び
 */
const emptySlots = (count: number): string[] => Array.from({ length: count }, () => '');

/**
 * 枠の値のうち、持ち物を置いた枠の値を並べる。
 *
 * @param values 枠の値の並び
 * @returns 空の文字でない枠の値の並び（枠の順）
 */
const filledOf = (values: readonly string[]): string[] => values.filter((value) => value !== '');

/**
 * 置き場所ごとに、持ち物を置いた枠の値を並べる。
 *
 * @param placement 持ち物の配置
 * @returns 置き場所ごとの、空の文字でない枠の値の並び
 */
const placedOf = (placement: SatasupeBelongingPlacement) => ({
  worn: filledOf(placement.worn),
  cargo: placement.cargo.map((values) => filledOf(values)),
  hideout: filledOf(placement.hideout),
});

/** 置き場所ごとの、持ち物を置いた枠の値の並び */
type PlacedValues = ReturnType<typeof placedOf>;

/**
 * 保管が同じ武器と一般装備を 1 つずつと、2 つの乗物を持つ持ち物を作る。
 *
 * @param storage 武器と一般装備の保管
 * @returns 種類ごとの持ち物
 */
const storedBelongingsOf = (storage: string): SatasupeBelongings =>
  belongingsOf({
    weapons: [weapon('試しの銃', storage)],
    outfits: [outfit('試しの薬', storage)],
    vehicles: [vehicle('試しの車'), vehicle('試しの船')],
  });

/**
 * 「試しの物1」から番号順に名称を並べる。
 *
 * @param count 名称の数
 * @returns 名称の並び
 */
const thingNamesOf = (count: number): string[] => Array.from({ length: count }, (_, index) => `試しの物${index + 1}`);

/**
 * 保管が「アジト」の一般装備だけを持つ持ち物を作る。名称は「試しの物1」から番号順にする。
 *
 * @param count 一般装備の数
 * @returns 種類ごとの持ち物
 */
const hideoutBelongingsOf = (count: number): SatasupeBelongings =>
  belongingsOf({ outfits: thingNamesOf(count).map((name) => outfit(name, 'アジト')) });

/**
 * 保管が「乗物」の武器と、1 つの乗物を持つ持ち物を作る。
 *
 * @param burden 乗物の荷物
 * @returns 種類ごとの持ち物
 */
const cargoBelongingsOf = (burden: string): SatasupeBelongings =>
  belongingsOf({ weapons: [weapon('試しの弓', '乗物')], vehicles: [vehicle('試しの車', burden)] });

/**
 * 保管が同じ 3 つの「試しの薬」の一般装備と、1 つの乗物を持つ持ち物を作る。
 *
 * @param storage 一般装備の保管
 * @returns 種類ごとの持ち物
 */
const threeMedicinesOf = (storage: string): SatasupeBelongings =>
  belongingsOf({
    outfits: [outfit('試しの薬', storage), outfit('試しの薬', storage), outfit('試しの薬', storage)],
    vehicles: [vehicle('試しの車')],
  });

describe('サタスペの持ち物の置き場所（サタスペの仕様書「持ち物の枠」）', () => {
  it.each<Case<PlacedValues, [storage: string]>>([
    {
      expected: { worn: ['試しの車', '試しの船'], cargo: [[], []], hideout: ['試しの銃', '試しの薬'] },
      params: ['アジト'],
    },
    {
      expected: { worn: ['試しの車', '試しの船'], cargo: [['試しの銃', '試しの薬'], []], hideout: [] },
      params: ['乗物'],
    },
  ])('乗物がある時の保管 $params の武器と一般装備の置き場所（代表的な値）', ({ expected, params }) => {
    const actual = placedOf(satasupeBelongingPlacementOf(storedBelongingsOf(...params), '0'));
    expect(actual).toEqual(expected);
  });

  it('乗物がない時、保管「乗物」の武器と一般装備は身に着けているに置く', () => {
    const belongings = belongingsOf({
      weapons: [weapon('試しの銃', '乗物')],
      outfits: [outfit('試しの薬', '乗物')],
    });
    expect(satasupeBelongingPlacementOf(belongings, '0')).toEqual({
      worn: ['試しの銃', '試しの薬'],
      cargo: [],
      hideout: emptySlots(10),
    });
  });

  it('乗物は身に着けているに置き、乗物の荷物の枠の並びは乗物の持ち物と同じ数と順', () => {
    const belongings = belongingsOf({ vehicles: [vehicle('試しの車', '1'), vehicle('試しの船', '2')] });
    expect(satasupeBelongingPlacementOf(belongings, '0')).toEqual({
      worn: ['試しの車', '試しの船'],
      cargo: [emptySlots(1), emptySlots(2)],
      hideout: emptySlots(10),
    });
  });

  it('枠は、武器と一般装備と乗物を置いた枠、持ち物を置いていない枠の順に並べ、種類ごとはシートの順', () => {
    const belongings = belongingsOf({
      weapons: [weapon('試しの銃'), weapon('試しの槍', 'アジト'), weapon('試しの刀'), weapon('試しの弓', '乗物')],
      outfits: [outfit('試しの寝袋', '乗物'), outfit('試しの薬'), outfit('試しの金庫', 'アジト')],
      vehicles: [vehicle('試しの車', '3')],
    });
    expect(satasupeBelongingPlacementOf(belongings, '6')).toEqual({
      worn: ['試しの銃', '試しの刀', '試しの薬', '試しの車', '', ''],
      cargo: [['試しの弓', '試しの寝袋', '']],
      hideout: ['試しの槍', '試しの金庫', ...emptySlots(8)],
    });
  });
});

describe('サタスペの持ち物の枠の数（サタスペの仕様書「持ち物の枠」）', () => {
  /** 2 つの武器を持つ持ち物 */
  const TWO_WEAPONS = belongingsOf({ weapons: [weapon('試しの銃'), weapon('試しの刀')] });

  it.each<Case<string[], [equipmentLimit: string]>>([
    { expected: emptySlots(7), params: ['7'] },
    { expected: emptySlots(150), params: ['150'] },
  ])('装備限界 $params の身に着けているの枠は空の値が上限の数（代表的な値）', ({ expected, params }) => {
    const actual = satasupeBelongingPlacementOf(belongingsOf({}), ...params).worn;
    expect(actual).toEqual(expected);
  });

  it.each<Case<string[], [equipmentLimit: string]>>([
    { expected: emptySlots(0), params: ['0'] },
    { expected: emptySlots(1), params: ['1'] },
  ])('装備限界 $params の身に着けているの枠は空の値が上限の数（境界値）', ({ expected, params }) => {
    const actual = satasupeBelongingPlacementOf(belongingsOf({}), ...params).worn;
    expect(actual).toEqual(expected);
  });

  it.each<Case<string[], [equipmentLimit: string]>>([
    { expected: emptySlots(7), params: [' 7'] },
    { expected: emptySlots(7), params: ['7 '] },
    { expected: emptySlots(7), params: ['07'] },
    { expected: emptySlots(7), params: ['+7'] },
    { expected: emptySlots(7), params: ['7.0'] },
    { expected: emptySlots(7), params: ['7.'] },
  ])('装備限界 $params の身に着けているの枠は空の値が上限の数（間違えやすいケース）', ({ expected, params }) => {
    const actual = satasupeBelongingPlacementOf(belongingsOf({}), ...params).worn;
    expect(actual).toEqual(expected);
  });

  it.each<Case<string[], [equipmentLimit: string]>>([
    { expected: ['試しの銃', '試しの刀'], params: ['1'] },
    { expected: ['試しの銃', '試しの刀'], params: ['2'] },
    { expected: ['試しの銃', '試しの刀', ''], params: ['3'] },
  ])('2 つの持ち物と装備限界 $params の身に着けているの枠の値は $expected（境界値）', ({ expected, params }) => {
    const actual = satasupeBelongingPlacementOf(TWO_WEAPONS, ...params).worn;
    expect(actual).toEqual(expected);
  });

  it.each<Case<string[], [count: number]>>([
    { expected: [...thingNamesOf(9), ''], params: [9] },
    { expected: thingNamesOf(10), params: [10] },
    { expected: thingNamesOf(11), params: [11] },
  ])('アジトに $params 個の持ち物を置いた時のアジトの枠の値（境界値）', ({ expected, params }) => {
    const actual = satasupeBelongingPlacementOf(hideoutBelongingsOf(...params), '0').hideout;
    expect(actual).toEqual(expected);
  });

  it.each<Case<string[][], [burden: string]>>([
    { expected: [['試しの弓', '', '', '']], params: ['4'] },
    { expected: [['試しの弓']], params: ['1'] },
    { expected: [['試しの弓']], params: ['0'] },
  ])('荷物 $params の乗物の荷物の枠は、荷物の値を上限にする（境界値）', ({ expected, params }) => {
    const actual = satasupeBelongingPlacementOf(cargoBelongingsOf(...params), '0').cargo;
    expect(actual).toEqual(expected);
  });

  it('装備限界は身に着けているの枠の数だけに当たる', () => {
    const belongings = belongingsOf({ vehicles: [vehicle('試しの車', '1')] });
    expect(satasupeBelongingPlacementOf(belongings, '20')).toEqual({
      worn: ['試しの車', ...emptySlots(19)],
      cargo: [emptySlots(1)],
      hideout: emptySlots(10),
    });
  });
});

describe('サタスペの持ち物の枠の値（サタスペの仕様書「持ち物の枠」）', () => {
  it.each<NamedCase<PlacedValues, [storage: string]>>([
    {
      name: '身に着けている',
      expected: { worn: ['試しの薬', '試しの薬', '試しの薬', '試しの車'], cargo: [[]], hideout: [] },
      params: [''],
    },
    {
      name: 'アジト',
      expected: { worn: ['試しの車'], cargo: [[]], hideout: ['試しの薬', '試しの薬', '試しの薬'] },
      params: ['アジト'],
    },
    {
      name: '最初の乗物の荷物',
      expected: { worn: ['試しの車'], cargo: [['試しの薬', '試しの薬', '試しの薬']], hideout: [] },
      params: ['乗物'],
    },
  ])(
    '$name に置いた名称の同じ 3 つの持ち物は枠に 1 つずつ置き、どの枠の値も持ち物の名称（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = placedOf(satasupeBelongingPlacementOf(threeMedicinesOf(...params), '0'));
      expect(actual).toEqual(expected);
    }
  );

  it('枠の値は持ち物の名称（1 行の値にした名称）にする', () => {
    const belonging: SatasupeBelonging<SatasupeOutfit> = {
      name: '試しの 薬',
      row: { storage: '', name: '試しの\n薬' },
    };
    const worn = satasupeBelongingPlacementOf(belongingsOf({ outfits: [belonging] }), '0').worn;
    expect(worn).toEqual(['試しの 薬']);
  });
});

describe('サタスペの持ち物の配置の定義の外の値（サタスペの仕様書「持ち物の枠」）', () => {
  /** 乗物がある時に、武器と一般装備と乗物を身に着けているに置いた配置 */
  const WORN_WITH_VEHICLES: SatasupeBelongingPlacement = {
    worn: ['試しの銃', '試しの薬', '試しの車', '試しの船'],
    cargo: [[], []],
    hideout: emptySlots(10),
  };
  /** 持ち物がない時に、身に着けているの枠を作らない配置 */
  const NO_WORN_SLOTS: SatasupeBelongingPlacement = { worn: [], cargo: [], hideout: emptySlots(10) };
  /** 保管が「乗物」の武器を、空の枠を足さずに乗物の荷物に置いた配置 */
  const CARGO_WITHOUT_EMPTY_SLOTS: SatasupeBelongingPlacement = {
    worn: ['試しの車'],
    cargo: [['試しの弓']],
    hideout: emptySlots(10),
  };

  it.each<NamedCase<SatasupeBelongingPlacement, PlacementParams>>([
    // 保管の「「アジト」か「乗物」」を破る（空の文字）
    {
      name: '乗物があり、武器と一般装備の保管が空の文字',
      expected: WORN_WITH_VEHICLES,
      params: [storedBelongingsOf(''), '0'],
    },
    // 保管の「「アジト」」を破る（頭に空白）
    {
      name: '乗物があり、武器と一般装備の保管が " アジト"',
      expected: WORN_WITH_VEHICLES,
      params: [storedBelongingsOf(' アジト'), '0'],
    },
    // 保管の「「乗物」」を破る（後ろに空白）
    {
      name: '乗物があり、武器と一般装備の保管が "乗物 "',
      expected: WORN_WITH_VEHICLES,
      params: [storedBelongingsOf('乗物 '), '0'],
    },
    // 装備限界の「0 以上」を破る
    { name: '持ち物がなく、装備限界が "-1"', expected: NO_WORN_SLOTS, params: [belongingsOf({}), '-1'] },
    // 装備限界の「整数」を破る
    { name: '持ち物がなく、装備限界が "1.5"', expected: NO_WORN_SLOTS, params: [belongingsOf({}), '1.5'] },
    // 荷物の「0 以上の整数」を破る（空の文字）
    {
      name: '保管が「乗物」の武器があり、乗物の荷物が空の文字',
      expected: CARGO_WITHOUT_EMPTY_SLOTS,
      params: [cargoBelongingsOf(''), '0'],
    },
    // 荷物の「0 以上の整数」を破る（数でない文字）
    {
      name: '保管が「乗物」の武器があり、乗物の荷物が "abc"',
      expected: CARGO_WITHOUT_EMPTY_SLOTS,
      params: [cargoBelongingsOf('abc'), '0'],
    },
    // 荷物の「0 以上」を破る
    {
      name: '保管が「乗物」の武器があり、乗物の荷物が "-1"',
      expected: CARGO_WITHOUT_EMPTY_SLOTS,
      params: [cargoBelongingsOf('-1'), '0'],
    },
  ])('$name の時は、既定の扱いで置く（エラーケース）', ({ expected, params }) => {
    const actual = satasupeBelongingPlacementOf(...params);
    expect(actual).toEqual(expected);
  });
});
