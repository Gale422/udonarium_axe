// サタスペの持ち物の単体テスト。
// 武器と一般装備と乗物の表の行のうち、名称が空でない行を、名称を 1 行の値にして持ち物にする処理を確かめる。
import {
  type SatasupeBelongings,
  satasupeBelongingsOf,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-belongings';
import type {
  SatasupeCharacter,
  SatasupeOutfit,
  SatasupeVehicle,
  SatasupeWeapon,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';

/** キャラクターの武器と一般装備と乗物の表 */
type BelongingTables = Partial<Pick<SatasupeCharacter, 'weapons' | 'outfits' | 'vehicles'>>;

/** 持ち物にする行の、表の行の名称と持ち物の名称の組 */
type BelongingEntry = readonly [rowName: string, name: string];

/**
 * 武器の表の行を作る。名称のほかの値は、どれも空でない決まった値にする。
 *
 * @param name 名称
 * @returns 武器の表の行
 */
const weaponRow = (name: string): SatasupeWeapon => ({
  storage: 'アジト',
  name,
  accuracy: '7',
  damage: '+1',
  range: '射撃',
  notes: '必殺12',
});

/**
 * 一般装備の表の行を作る。保管は空でない決まった値にする。
 *
 * @param name 名称
 * @returns 一般装備の表の行
 */
const outfitRow = (name: string): SatasupeOutfit => ({ storage: 'アジト', name });

/**
 * 乗物の表の行を作る。名称のほかの値は、どれも空でない決まった値にする。
 *
 * @param name 名称
 * @returns 乗物の表の行
 */
const vehicleRow = (name: string): SatasupeVehicle => ({
  name,
  speed: '3',
  frame: '1',
  burden: '2',
  notes: '試しの特殊機能',
});

/**
 * 武器と一般装備と乗物の表のほかは、値が空の文字で表が空のキャラクターを作る。
 *
 * @param tables 武器と一般装備と乗物の表（渡さない表は空）
 * @returns サタスペのキャラクター
 */
const characterWith = (tables: BelongingTables): SatasupeCharacter => ({
  environments: { crime: '', life: '', love: '', culture: '', combat: '' },
  gifts: { body: '', mind: '' },
  powers: { total: '', initiative: '', attack: '', destroy: '' },
  emotion: '',
  conditions: { trauma: '', addiction: '', prisoner: '', san: '', cthulhu: '' },
  hideout: { place: '', comfort: '', security: '' },
  equipmentLimit: '',
  weapons: [],
  outfits: [],
  vehicles: [],
  karmas: [],
  hobbies: [],
  profile: {
    kana: '',
    player: '',
    team: '',
    surface: '',
    alliance: '',
    hierarchy: '',
    homeland: '',
    sex: '',
    age: '',
    style: '',
    likes: '',
    dislikes: '',
    favorites: '',
    movie: '',
    languages: '',
    memo: '',
  },
  sheetUrl: '',
  ...tables,
});

/**
 * 種類ごとの持ち物を作る。
 *
 * @param belongings 種類ごとの持ち物（渡さない種類は持ち物なし）
 * @returns 種類ごとの持ち物
 */
const belongingsWith = (belongings: Partial<SatasupeBelongings>): SatasupeBelongings => ({
  weapons: [],
  outfits: [],
  vehicles: [],
  ...belongings,
});

/** 持ち物の種類ごとの、キャラクターと種類ごとの持ち物の作り方 */
interface BelongingKind {
  /** 種類の名前 */
  readonly kind: string;
  /** 名称の並びから、その種類の表だけに行を持つキャラクターを作る */
  readonly characterOf: (names: readonly string[]) => SatasupeCharacter;
  /** 表の行の名称と持ち物の名称の組の並びから、その種類だけに持ち物を持つ種類ごとの持ち物を作る */
  readonly belongingsOf: (entries: readonly BelongingEntry[]) => SatasupeBelongings;
}

/** 持ち物にする表の全部の種類 */
const KINDS: readonly BelongingKind[] = [
  {
    kind: '武器',
    characterOf: (names) => characterWith({ weapons: names.map(weaponRow) }),
    belongingsOf: (entries) =>
      belongingsWith({ weapons: entries.map(([rowName, name]) => ({ name, row: weaponRow(rowName) })) }),
  },
  {
    kind: '一般装備',
    characterOf: (names) => characterWith({ outfits: names.map(outfitRow) }),
    belongingsOf: (entries) =>
      belongingsWith({ outfits: entries.map(([rowName, name]) => ({ name, row: outfitRow(rowName) })) }),
  },
  {
    kind: '乗物',
    characterOf: (names) => characterWith({ vehicles: names.map(vehicleRow) }),
    belongingsOf: (entries) =>
      belongingsWith({ vehicles: entries.map(([rowName, name]) => ({ name, row: vehicleRow(rowName) })) }),
  },
];

/** 持ち物の組。組の名前と、期待値と、持ち物を作る関数へ渡す引数の並び */
interface BelongingsCase {
  /** テストの名前に出す組の名前 */
  readonly name: string;
  readonly expected: SatasupeBelongings;
  readonly params: Parameters<typeof satasupeBelongingsOf>;
}

/**
 * 全部の種類の表に、同じ名称の行を当てる組を作る。組の名前は種類の名前にする。
 *
 * @param names 表の行の名称の並び（シートの順）
 * @param entries 持ち物にする行の、表の行の名称と持ち物の名称の組の並び（シートの順）
 * @returns 種類ごとの組（持ち物にする表の種類の順）
 */
const casesOf = (names: readonly string[], entries: readonly BelongingEntry[]): BelongingsCase[] =>
  KINDS.map(({ kind, characterOf, belongingsOf }): BelongingsCase => ({
    name: kind,
    expected: belongingsOf(entries),
    params: [characterOf(names)],
  }));

/** 名称が同じ 2 つの行の表を当てる組 */
const SAME_NAME_CASES = casesOf(
  ['試しの品', '試しの品'],
  [
    ['試しの品', '試しの品'],
    ['試しの品', '試しの品'],
  ]
);

/** 名称が空の文字の行と、空白だけの名称の行を混ぜた表を当てる組 */
const MIXED_NAME_CASES = casesOf(
  ['試しの品', '', ' ', '　', '\n', '試しの品2'],
  [
    ['試しの品', '試しの品'],
    [' ', ' '],
    ['　', '　'],
    ['\n', ' '],
    ['試しの品2', '試しの品2'],
  ]
);

describe('サタスペの持ち物の名称（サタスペの仕様書「名称の改行と番号」）', () => {
  it.each(casesOf(['試しの\n品'], [['試しの\n品', '試しの 品']]))(
    '$name の名称の改行は半角の空白にする（代表的な値）',
    ({ expected, params }) => {
      const actual = satasupeBelongingsOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each(SAME_NAME_CASES)(
    '$name の同じ名称の行は、番号を付けずに、別々の持ち物にする（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = satasupeBelongingsOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('サタスペの持ち物になる行（サタスペの仕様書「持ち物の枠」）', () => {
  it('持ち物にする表は、武器と一般装備と乗物の 3 つ', () => {
    expect(KINDS.map(({ kind }) => kind)).toEqual(['武器', '一般装備', '乗物']);
  });

  it('武器と一般装備と乗物の表の行を、それぞれの種類の持ち物にする', () => {
    const weapon = weaponRow('試しの銃');
    const outfit = outfitRow('試しの薬');
    const vehicle = vehicleRow('試しの車');
    const character = characterWith({ weapons: [weapon], outfits: [outfit], vehicles: [vehicle] });
    expect(satasupeBelongingsOf(character)).toEqual({
      weapons: [{ name: '試しの銃', row: weapon }],
      outfits: [{ name: '試しの薬', row: outfit }],
      vehicles: [{ name: '試しの車', row: vehicle }],
    });
  });

  it.each(MIXED_NAME_CASES)(
    '$name の表の、名称が空の文字でない行だけを、シートの順に持ち物にし、表の行は加工せずに持つ（境界値）',
    ({ expected, params }) => {
      const actual = satasupeBelongingsOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each([
    // 「名称が空の値でない」を破る（名称が空の文字の行だけの表）
    ...casesOf(['', ''], []),
  ])('$name の名称が空の行は、ほかの値があっても持ち物にしない（エラーケース）', ({ expected, params }) => {
    const actual = satasupeBelongingsOf(...params);
    expect(actual).toEqual(expected);
  });

  it('表がどれも空なら、どの種類の持ち物もない', () => {
    expect(satasupeBelongingsOf(characterWith({}))).toEqual({ weapons: [], outfits: [], vehicles: [] });
  });
});
