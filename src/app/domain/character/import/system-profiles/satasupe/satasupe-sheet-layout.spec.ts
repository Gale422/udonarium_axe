// サタスペのゲームデータの作り方の単体テスト。
// サタスペのキャラクターから、仕様書の順のセクションとグループと項目のゲームデータを作る処理を確かめる。
// 中身のないグループとセクションを除くのはコマの中身の出し方なので、ここでは除かずに返すことを確かめる。
import {
  fieldValueOf,
  type PieceField,
  type PieceFieldSettings,
  type PieceInnerGroup,
  type PieceSection,
} from '@axe/domain/character/import/sheet-import-piece-contents';
import type { SatasupeCharacter } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import { satasupeGameDataOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-sheet-layout';
import { satasupeCharacterOf, satasupeSheet } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { SheetChange, sheetFrom, withValueAt } from '@axe/testing/sheet-import/sheet-changes';

/** 仕様書のセクションの名前（仕様書の順） */
const SECTION_NAMES = ['リソース', '能力値', '装備品', '乗物', 'アジト', '武器', 'カルマ', '状態', 'プロフィール'];

/** 架空のシートのアドレス */
const SHEET_URL = 'https://character-sheets.appspot.com/satasupe/edit.html?key=test0001';

/** シートの値を 1 つ当てて、項目に入る値を見る組 */
interface SheetValueCase {
  /** 項目に入る値 */
  readonly expected: string;
  /** 当てるシートの値 */
  readonly params: readonly [string];
}

/** 数値とリソースの項目に当てる 10 進の数（代表的な値）。項目には書かれたまま入る */
const DECIMAL_TYPICAL: SheetValueCase[] = [
  { expected: '-1', params: ['-1'] },
  { expected: '1.5', params: ['1.5'] },
];

/** 数値とリソースの項目に当てる 10 進の数（境界値）。数の形の外にある前後の空白も、書かれたまま入る */
const DECIMAL_BOUNDARY: SheetValueCase[] = [{ expected: ' 5', params: [' 5'] }];

/** 数値とリソースの項目に当てる 10 進の数（間違えやすいケース）。先頭の 0 も、数に直さずに書かれたまま入る */
const DECIMAL_TRICKY: SheetValueCase[] = [{ expected: '03', params: ['03'] }];

/**
 * 数値とリソースの項目に当てる数でない値（エラーケース）と、項目に入る初期値（仕様書が決めない項目は空の文字）。
 * 数でない値は空の値なので初期値になる。
 * 数の形のすぐ外の代表だけを当て、ほかの数でない値は 10 進の数の見分けのテストが受け持つ。
 */
const NON_DECIMAL: SheetValueCase[] = [
  // 数の形の「残りは数字と 1 つまでの小数点だけ」を破る
  { expected: '', params: ['5点'] },
];

/**
 * 架空のシートに変える道具をかけて、キャラクターに読む。
 *
 * @param changes 変える道具
 * @returns サタスペのキャラクター
 */
const characterOf = (...changes: SheetChange[]): SatasupeCharacter => satasupeCharacterOf(satasupeSheet(...changes));

/**
 * 架空のシートに変える道具をかけて、ゲームデータを作る。
 *
 * @param changes 変える道具
 * @returns ゲームデータのセクション（作った順）
 */
const gameDataOf = (...changes: SheetChange[]): PieceSection[] => satasupeGameDataOf(characterOf(...changes));

/**
 * 名前のセクションを取り出す。
 *
 * @param sections セクションの並び
 * @param name セクションの名前
 * @returns セクション
 * @throws {Error} セクションがないとき
 */
const sectionOf = (sections: readonly PieceSection[], name: string): PieceSection => {
  const found = sections.find((section) => section.name === name);
  if (!found) throw new Error(`セクションがない: ${name}`);
  return found;
};

/**
 * 名前のグループを取り出す。
 *
 * @param groups グループかグループの中のグループの並び
 * @param name グループの名前
 * @returns グループ
 * @throws {Error} グループがないとき
 */
const groupOf = <Group extends PieceInnerGroup>(groups: readonly Group[], name: string): Group => {
  const found = groups.find((group) => group.name === name);
  if (!found) throw new Error(`グループがない: ${name}`);
  return found;
};

/**
 * ゲームデータのセクションの中のグループを取り出す。
 *
 * @param sections ゲームデータのセクション
 * @param sectionName セクションの名前
 * @param groupName グループの名前
 * @returns グループ
 */
const groupAt = (sections: readonly PieceSection[], sectionName: string, groupName: string) =>
  groupOf(sectionOf(sections, sectionName).groups, groupName);

/**
 * 値を 1 つ持つ項目の値を並べる。
 *
 * @param fields 項目
 * @returns 項目の値の並び
 * @throws {Error} 値を 1 つ持つ項目でない項目があるとき
 */
const valuesOf = (fields: readonly PieceField[]): string[] =>
  fields.map((field) => {
    if (field.kind === 'resource' || field.kind === 'calc') throw new Error(`値を 1 つ持つ項目でない: ${field.name}`);
    return field.value;
  });

/**
 * 名前のリソースの項目を取り出す。
 *
 * @param fields 項目
 * @param name 項目の名前
 * @returns リソースの項目
 * @throws {Error} その名前のリソースの項目がないとき
 */
const resourceOf = (fields: readonly PieceField[], name: string) => {
  const found = fields.find((field) => field.name === name);
  if (found?.kind !== 'resource') throw new Error(`リソースの項目がない: ${name}`);
  return found;
};

/**
 * ゲームデータの組み方（セクションとグループとグループの中のグループと項目の名前）を並べる。
 *
 * @param sections ゲームデータのセクション
 * @returns セクションごとの名前の入れ子
 */
const structureOf = (sections: readonly PieceSection[]) =>
  sections.map((section) => [
    section.name,
    section.groups.map((group) => [
      group.name,
      group.fields.map((field) => field.name),
      (group.groups ?? []).map((inner) => [inner.name, inner.fields.map((field) => field.name)]),
    ]),
  ]);

/**
 * 値を 1 つ持つ項目を作る。
 *
 * @param kind 種別
 * @param name 項目の名前
 * @param value 値
 * @param initial 初期値
 * @param settings 項目の設定
 * @returns 項目
 */
const singleField = (
  kind: 'text' | 'note' | 'number',
  name: string,
  value: string,
  initial = '',
  settings: PieceFieldSettings = {}
): PieceField => ({ kind, name, settings, initial, value });

/**
 * 設定と初期値のないテキストの項目を作る。
 *
 * @param name 項目の名前
 * @param value 値
 * @returns テキストの項目
 */
const textField = (name: string, value: string): PieceField => singleField('text', name, value);

/**
 * 設定と初期値のない長文の項目を作る。
 *
 * @param name 項目の名前
 * @param value 値
 * @returns 長文の項目
 */
const noteField = (name: string, value: string): PieceField => singleField('note', name, value);

/**
 * 数値の項目を作る。
 *
 * @param name 項目の名前
 * @param value 値
 * @param initial 初期値
 * @param settings 項目の設定
 * @returns 数値の項目
 */
const numberField = (name: string, value: string, initial = '', settings: PieceFieldSettings = {}): PieceField =>
  singleField('number', name, value, initial, settings);

/**
 * 持ち物の枠（名前が「アイテム」のテキストの項目）を作る。
 *
 * @param value 枠の値
 * @returns 枠の項目
 */
const slotField = (value: string): PieceField => textField('アイテム', value);

/**
 * 持ち物を置いていない枠の値を並べる。
 *
 * @param count 枠の数
 * @returns 空の文字の並び
 */
const emptySlots = (count: number): string[] => Array.from({ length: count }, () => '');

describe('キャラクターシートのゲームデータ（サタスペの仕様書「キャラクターシートのゲームデータ」）', () => {
  it('セクションは仕様書の 9 つをちょうど仕様書の順に並べる', () => {
    expect(gameDataOf().map((section) => section.name)).toEqual(SECTION_NAMES);
  });

  it('武器と乗物とカルマの表が空でも 9 つのセクションを仕様書の順に返し、その 3 つのセクションはグループを持たない', () => {
    const sections = gameDataOf(withValueAt('weapons', []), withValueAt('vehicles', []), withValueAt('karma', []));
    expect(sections.map((section) => section.name)).toEqual(SECTION_NAMES);
    expect(['乗物', '武器', 'カルマ'].map((name) => sectionOf(sections, name).groups)).toEqual([[], [], []]);
  });

  it('テーブル表示にするのは武器のセクションだけで、ポップアップ表示にするのはリソースのグループ「基本」だけ', () => {
    const sections = gameDataOf();
    expect(sections.filter((section) => section.settings?.table).map((section) => section.name)).toEqual(['武器']);
    const popupPaths = sections.flatMap((section) =>
      section.groups.flatMap((group) => [
        ...(group.settings?.popup ? [`${section.name}/${group.name}`] : []),
        ...(group.groups ?? [])
          .filter((inner) => inner.settings?.popup)
          .map((inner) => `${section.name}/${group.name}/${inner.name}`),
      ])
    );
    expect(popupPaths).toEqual(['リソース/基本']);
  });

  it('シートに値のない項目も、値のあるシートと同じグループと項目の並びで作る', () => {
    const blank = gameDataOf(withValueAt('base', {}), withValueAt('cond', {}), withValueAt('home', {}));
    expect(structureOf(blank)).toEqual(structureOf(gameDataOf()));
  });
});

describe('基本の項目（サタスペの仕様書「基本の項目」）', () => {
  /**
   * キャラクターのシートのアドレスを変えてゲームデータを作り、プロフィールのグループ「基本」の最後の項目を取り出す。
   *
   * @param sheetUrl キャラクターのシートのアドレス
   * @returns プロフィールのグループ「基本」の最後の項目
   */
  const lastProfileFieldOf = (sheetUrl: string): PieceField | undefined =>
    groupAt(satasupeGameDataOf({ ...characterOf(), sheetUrl }), 'プロフィール', '基本').fields.at(-1);

  it.each<{ expected: PieceField; params: [string] }>([
    { expected: noteField('参照元', SHEET_URL), params: [SHEET_URL] },
  ])(
    '参照元はプロフィールのグループ「基本」の最後の長文の項目で、値はキャラクターのシートのアドレス $params（代表的な値）',
    ({ expected, params }) => {
      const actual = lastProfileFieldOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<{ expected: PieceField; params: [string] }>([{ expected: noteField('参照元', ''), params: [''] }])(
    '参照元はプロフィールのグループ「基本」の最後の長文の項目で、キャラクターのシートのアドレスが $params なら値は空の文字（境界値）',
    ({ expected, params }) => {
      const actual = lastProfileFieldOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('リソースのセクション（サタスペの仕様書「リソースのセクション」）', () => {
  /**
   * サイフのマスに印を付けたシートの生活の値を変えて、サイフの現在値と最大値を取り出す。
   *
   * @param life シートの生活の値
   * @returns サイフの現在値と最大値
   */
  const walletOf = (life: string) => {
    const sections = gameDataOf(withValueAt('base.abl.life.value', life), withValueAt('cond.wallet.value', '1'));
    return resourceOf(groupAt(sections, 'リソース', '基本').fields, 'サイフ').value;
  };

  /**
   * シートの値を 1 つ当てる組を、サイフの現在値と最大値の両方にその値が入る組にする。
   *
   * @param cases シートの生活の値を 1 つ当てる組
   * @returns サイフの現在値と最大値を見る組
   */
  const walletCasesOf = (cases: readonly SheetValueCase[]) =>
    cases.map(({ expected, params }) => ({ expected: { current: expected, max: expected }, params }));

  /**
   * シートの性業値を変えて、性業値の項目の値を取り出す。
   *
   * @param emotion シートの性業値
   * @returns 性業値の項目の値
   */
  const emotionOf = (emotion: string): string => {
    const group = groupAt(gameDataOf(withValueAt('base.emotion', emotion)), 'リソース', '基本');
    return fieldValueOf(group, '性業値');
  };

  it('グループ「基本」だけを持ち、ポップアップ表示にする', () => {
    const { groups } = sectionOf(gameDataOf(), 'リソース');
    expect(groups.map((group) => group.name)).toEqual(['基本']);
    expect(groups[0].settings).toEqual({ popup: true });
  });

  it('グループ「基本」の 6 つの項目の名前と種別と設定と初期値と値は、ちょうど仕様書の表のとおり', () => {
    expect(groupAt(gameDataOf(), 'リソース', '基本').fields).toEqual([
      {
        kind: 'resource',
        name: '肉体点',
        settings: { min: 0, changeEffect: true },
        initial: { current: '10', max: '10' },
        value: { current: '10', max: '10' },
      },
      {
        kind: 'resource',
        name: '精神点',
        settings: { min: 0, changeEffect: true },
        initial: { current: '10', max: '10' },
        value: { current: '10', max: '10' },
      },
      {
        kind: 'resource',
        name: 'サイフ',
        settings: { min: 0 },
        initial: { current: '', max: '' },
        value: { current: '2', max: '2' },
      },
      { kind: 'calc', name: '肉体重傷', settings: { formula: 'min(1,max(0,6-肉体点))' } },
      { kind: 'calc', name: '精神重傷', settings: { formula: 'min(1,max(0,6-精神点))' } },
      numberField('性業値', '7'),
    ]);
  });

  it.each(walletCasesOf([{ expected: '2', params: ['2'] }, ...DECIMAL_TYPICAL]))(
    'サイフの現在値と最大値は、サイフのマスの印によらず、シートの生活の値が $params なら $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = walletOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each(walletCasesOf(DECIMAL_BOUNDARY))(
    'サイフの現在値と最大値は、サイフのマスの印によらず、シートの生活の値が $params なら $expected（境界値）',
    ({ expected, params }) => {
      const actual = walletOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each(walletCasesOf(DECIMAL_TRICKY))(
    'サイフの現在値と最大値は、サイフのマスの印によらず、シートの生活の値が $params なら $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = walletOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each(walletCasesOf(NON_DECIMAL))(
    'サイフの現在値と最大値は、シートの生活の値が定義の外の $params なら初期値の $expected（エラーケース）',
    ({ expected, params }) => {
      const actual = walletOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each(DECIMAL_TYPICAL)(
    '性業値の項目の値は、シートの性業値が $params なら $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = emotionOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each(DECIMAL_BOUNDARY)(
    '性業値の項目の値は、シートの性業値が $params なら $expected（境界値）',
    ({ expected, params }) => {
      const actual = emotionOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each(DECIMAL_TRICKY)(
    '性業値の項目の値は、シートの性業値が $params なら $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = emotionOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each(NON_DECIMAL)(
    '性業値の項目の値は、シートの性業値が定義の外の $params なら初期値の空の文字（エラーケース）',
    ({ expected, params }) => {
      const actual = emotionOf(...params);
      expect(actual).toBe(expected);
    }
  );
});

describe('能力値のセクション（サタスペの仕様書「能力値のセクション」）', () => {
  /** 能力値のグループのうちシートの値を入れる項目と、そのシートの項目の道筋（仕様書の順） */
  const ABILITY_ITEMS = [
    { group: '環境値', field: '犯罪', path: 'base.abl.crime.value' },
    { group: '環境値', field: '生活', path: 'base.abl.life.value' },
    { group: '環境値', field: '恋愛', path: 'base.abl.love.value' },
    { group: '環境値', field: '教養', path: 'base.abl.culture.value' },
    { group: '環境値', field: '戦闘', path: 'base.abl.combat.value' },
    { group: '天分値', field: '肉体', path: 'base.gift.body.value' },
    { group: '天分値', field: '精神', path: 'base.gift.mind.value' },
    { group: '戦闘力', field: '戦闘力', path: 'base.power.total.value' },
    { group: '戦闘力', field: '反応力', path: 'base.power.initiative' },
    { group: '戦闘力', field: '攻撃力', path: 'base.power.attack' },
    { group: '戦闘力', field: '破壊力', path: 'base.power.destroy' },
  ];

  /** 能力値のグループのうちシートの値を入れる項目と、そのシートの項目の道筋 */
  type AbilityItem = (typeof ABILITY_ITEMS)[number];

  /** 能力値の項目にシートの値を 1 つ当てる組。名前はグループと項目の名前 */
  interface AbilityCase {
    readonly name: string;
    /** 項目に入る値 */
    readonly expected: string;
    /** 当てる項目と、当てるシートの値 */
    readonly params: readonly [AbilityItem, string];
  }

  /**
   * シートの能力値を 1 つ変えて、能力値のセクションのその項目の値を取り出す。
   *
   * @param item 能力値の項目と、そのシートの項目の道筋
   * @param sheetValue シートの値
   * @returns 項目の値
   */
  const abilityValueOf = (item: AbilityItem, sheetValue: string): string =>
    fieldValueOf(groupAt(gameDataOf(withValueAt(item.path, sheetValue)), '能力値', item.group), item.field);

  /**
   * シートの値を 1 つ当てる組を、能力値の項目ごとに当てる組にする。
   *
   * @param cases シートの値を 1 つ当てる組
   * @returns 能力値の項目ごとの組（項目の順）
   */
  const abilityCasesOf = (cases: readonly SheetValueCase[]): AbilityCase[] =>
    ABILITY_ITEMS.flatMap((item) =>
      cases.map(({ expected, params: [sheetValue] }): AbilityCase => ({
        name: `${item.group}の${item.field}`,
        expected,
        params: [item, sheetValue],
      }))
    );

  it('グループと項目の名前の並びはちょうど仕様書のとおりで、どれも数値の項目', () => {
    const { groups } = sectionOf(gameDataOf(), '能力値');
    expect(groups.map((group) => [group.name, group.fields.map((field) => field.name)])).toEqual([
      ['環境値', ['犯罪', '生活', '恋愛', '教養', '戦闘']],
      ['天分値', ['肉体', '精神']],
      ['戦闘力', ['戦闘力', '反応力', '攻撃力', '破壊力']],
      ['判定', ['ファンブル率']],
    ]);
    expect(groups.flatMap((group) => group.fields).every((field) => field.kind === 'number')).toBe(true);
  });

  it('当てる項目はグループ「判定」のほかの全部の項目（11）と同じ並び', () => {
    const { groups } = sectionOf(gameDataOf(), '能力値');
    const fieldPaths = groups
      .filter((group) => group.name !== '判定')
      .flatMap((group) => group.fields.map((field) => `${group.name}/${field.name}`));
    expect(ABILITY_ITEMS).toHaveLength(11);
    expect(ABILITY_ITEMS.map((item) => `${item.group}/${item.field}`)).toEqual(fieldPaths);
  });

  it('架空のシートの能力値をシートの値のまま入れる', () => {
    const { groups } = sectionOf(gameDataOf(), '能力値');
    expect(groups.map((group) => valuesOf(group.fields))).toEqual([
      ['3', '2', '1', '4', '2'],
      ['4', '3'],
      ['8', '5', '4', '2'],
      ['1'],
    ]);
  });

  it.each(abilityCasesOf(DECIMAL_TYPICAL))(
    '$name の値は、シートの値が $params.1 なら $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = abilityValueOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each(abilityCasesOf(DECIMAL_BOUNDARY))(
    '$name の値は、シートの値が $params.1 なら $expected（境界値）',
    ({ expected, params }) => {
      const actual = abilityValueOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each(abilityCasesOf(DECIMAL_TRICKY))(
    '$name の値は、シートの値が $params.1 なら $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = abilityValueOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each(abilityCasesOf(NON_DECIMAL))(
    '$name の値は、シートの値が定義の外の $params.1 なら初期値の空の文字（エラーケース）',
    ({ expected, params }) => {
      const actual = abilityValueOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it('ファンブル率は、値 1 と初期値 1 の数値の項目', () => {
    expect(groupAt(gameDataOf(), '能力値', '判定').fields).toEqual([numberField('ファンブル率', '1', '1')]);
  });
});

describe('装備品のセクション（サタスペの仕様書「装備品のセクション」「持ち物の枠」「名称の改行と番号」）', () => {
  /**
   * シートの装備限界を変えて、装備限界の項目の値を取り出す。
   *
   * @param limit シートの装備限界
   * @returns 装備限界の項目の値
   */
  const limitOf = (limit: string): string => {
    const group = groupAt(gameDataOf(withValueAt('outfitstotal.limit', limit)), '装備品', '身に着けている');
    return fieldValueOf(group, '装備限界');
  };

  it('グループ「身に着けている」に、装備限界（単位「枠」）を置き、その後ろに身に着けているの枠を武器と一般装備と乗物と空の枠の順に並べる', () => {
    const { groups } = sectionOf(gameDataOf(), '装備品');
    expect(groups.map((group) => group.name)).toEqual(['身に着けている']);
    expect(groups[0].fields).toEqual([
      numberField('装備限界', '7', '', { unit: '枠' }),
      slotField('架空の拳銃'),
      slotField('架空のバット'),
      slotField('架空の携帯電話'),
      slotField('架空のスクーター'),
      ...emptySlots(3).map(slotField),
    ]);
  });

  it.each(DECIMAL_TYPICAL)(
    '装備限界の項目の値は、シートの装備限界が $params なら $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = limitOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each(DECIMAL_BOUNDARY)(
    '装備限界の項目の値は、シートの装備限界が $params なら $expected（境界値）',
    ({ expected, params }) => {
      const actual = limitOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each(DECIMAL_TRICKY)(
    '装備限界の項目の値は、シートの装備限界が $params なら $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = limitOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each(NON_DECIMAL)(
    '装備限界の項目の値は、シートの装備限界が定義の外の $params なら初期値の空の文字（エラーケース）',
    ({ expected, params }) => {
      const actual = limitOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it('枠の値は、名称の改行を空白にした名前（改行と空白だけが違う名称は同じ値）', () => {
    const sections = gameDataOf(
      withValueAt('weapons', [{ name: '試しの\n薬' }]),
      withValueAt('outfits', [{ name: '試しの 薬' }]),
      withValueAt('vehicles', []),
      withValueAt('outfitstotal.limit', '0')
    );
    expect(valuesOf(groupAt(sections, '装備品', '身に着けている').fields.slice(1))).toEqual(['試しの 薬', '試しの 薬']);
  });
});

describe('乗物のセクション（サタスペの仕様書「乗物のセクション」「持ち物の枠」「名称の改行と番号」）', () => {
  it('名称のある乗物ごとにグループを作り、中のグループ「基本」に 4 つのテキストの項目を、「荷物」にその乗物の荷物の枠を並べる', () => {
    const { groups } = sectionOf(gameDataOf(), '乗物');
    expect(groups.map((group) => group.name)).toEqual(['架空のスクーター']);
    expect(groups[0].fields).toEqual([]);
    expect(groups[0].groups?.map((inner) => ({ name: inner.name, fields: inner.fields }))).toEqual([
      {
        name: '基本',
        fields: [
          textField('スピード', '3'),
          textField('車体', '1'),
          textField('荷物', '2'),
          textField('特殊機能', '身軽'),
        ],
      },
      { name: '荷物', fields: [slotField('架空の寝袋'), slotField('')] },
    ]);
  });

  it('グループの名前は名称の改行を空白にした名前に名前の番号を付けた名前で、名称が空の行にはグループを作らない', () => {
    const { groups } = sectionOf(
      gameDataOf(
        withValueAt('vehicles', [
          { name: '試しの車' },
          { name: '試しの車', burden: '1' },
          { name: null, speed: '2' },
          { name: '試しの\n車' },
          { name: '試しの車' },
        ])
      ),
      '乗物'
    );
    expect(groups.map((group) => group.name)).toEqual(['試しの車', '試しの車(2)', '試しの 車', '試しの車(3)']);
  });

  it('保管「乗物」の持ち物は最初の乗物の荷物の枠に置き、どの乗物の荷物の枠の数もその乗物の荷物の値（0 なら枠のないグループ「荷物」）', () => {
    const { groups } = sectionOf(
      gameDataOf(
        withValueAt('weapons', []),
        withValueAt('outfits', [{ place: '乗物', name: '試しの寝袋' }]),
        withValueAt('vehicles', [
          { name: '試しの車', burden: '1' },
          { name: '試しの舟', burden: '2' },
          { name: '試しの艇', burden: '0' },
        ])
      ),
      '乗物'
    );
    expect(groups.map((group) => [group.name, valuesOf(groupOf(group.groups ?? [], '荷物').fields)])).toEqual([
      ['試しの車', ['試しの寝袋']],
      ['試しの舟', ['', '']],
      ['試しの艇', []],
    ]);
  });
});

describe('アジトのセクション（サタスペの仕様書「アジトのセクション」「持ち物の枠」）', () => {
  /**
   * シートの快適度を変えて、快適度の項目の値を取り出す。
   *
   * @param comfort シートの快適度
   * @returns 快適度の項目の値
   */
  const comfortOf = (comfort: string): string => {
    const group = groupAt(gameDataOf(withValueAt('home.comfortable', comfort)), 'アジト', '基本');
    return fieldValueOf(group, '快適度');
  };

  it('グループ「基本」に 3 つの項目を、「置いてある物」に 10 の枠を並べる', () => {
    const { groups } = sectionOf(gameDataOf(), 'アジト');
    expect(groups.map((group) => group.name)).toEqual(['基本', '置いてある物']);
    expect(groups[0].fields).toEqual([
      textField('場所', '架空の倉庫街'),
      numberField('快適度', '10'),
      textField('セキュリティ', '3'),
    ]);
    expect(groups[1].fields).toEqual([
      slotField('架空の猟銃'),
      slotField('架空の金庫'),
      ...emptySlots(8).map(slotField),
    ]);
  });

  it.each(DECIMAL_TYPICAL)(
    '快適度の項目の値は、シートの快適度が $params なら $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = comfortOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each(DECIMAL_BOUNDARY)(
    '快適度の項目の値は、シートの快適度が $params なら $expected（境界値）',
    ({ expected, params }) => {
      const actual = comfortOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each(DECIMAL_TRICKY)(
    '快適度の項目の値は、シートの快適度が $params なら $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = comfortOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each(NON_DECIMAL)(
    '快適度の項目の値は、シートの快適度が定義の外の $params なら初期値の空の文字（エラーケース）',
    ({ expected, params }) => {
      const actual = comfortOf(...params);
      expect(actual).toBe(expected);
    }
  );
});

describe('武器のセクション（サタスペの仕様書「武器のセクション」「持ち物の枠」「名称の改行と番号」）', () => {
  /**
   * 名称が a の 1 行だけの武器の表のシートから、武器のグループの項目の値を取り出す。
   *
   * @param field 項目の名前
   * @param row 武器の表の行の、名称のほかの値
   * @returns 項目の値
   */
  const weaponFieldValueOf = (field: string, row: Record<string, string>): string => {
    const [group] = sectionOf(gameDataOf(withValueAt('weapons', [{ name: 'a', ...row }])), '武器').groups;
    return fieldValueOf(group, field);
  };

  it('テーブル表示にし、武器ごとのグループに 5 つの項目を仕様書の順と種別で並べる', () => {
    const section = sectionOf(gameDataOf(), '武器');
    expect(section.settings).toEqual({ table: true });
    expect(section.groups.map((group) => ({ name: group.name, fields: group.fields }))).toEqual([
      {
        name: '架空の拳銃',
        fields: [
          textField('命中', '7'),
          textField('ダメージ', '+5'),
          textField('射程', '射撃'),
          numberField('必殺', '12'),
          textField('特殊機能', '暗器、必殺12'),
        ],
      },
      {
        name: '架空のバット',
        fields: [
          textField('命中', '8'),
          textField('ダメージ', '+{破壊力}+1'),
          textField('射程', '格闘'),
          numberField('必殺', ''),
          textField('特殊機能', ''),
        ],
      },
      {
        name: '架空の猟銃',
        fields: [
          textField('命中', '9'),
          textField('ダメージ', '+6'),
          textField('射程', '射撃'),
          numberField('必殺', ''),
          textField('特殊機能', ''),
        ],
      },
    ]);
  });

  it('名称のある行ごとにグループを作り、5 つの値が全部同じ行は 1 つにまとめ、グループの名前は名前の番号を付けた名前（まとめた武器も持ち物の枠には行ごとに 1 つずつ置き、枠の値は名称）', () => {
    const sections = gameDataOf(
      withValueAt('weapons', [
        { name: '試しの銃', aim: '7' },
        { place: 'アジト', name: '試しの銃', aim: '7' },
        { name: null, aim: '9' },
        { place: 'アジト', name: '試しの銃', aim: '8' },
        { name: '試しの\n刀', aim: '9' },
      ]),
      withValueAt('outfits', []),
      withValueAt('vehicles', [])
    );
    expect(sectionOf(sections, '武器').groups.map((group) => [group.name, fieldValueOf(group, '命中')])).toEqual([
      ['試しの銃', '7'],
      ['試しの銃(2)', '8'],
      ['試しの 刀', '9'],
    ]);
    expect(valuesOf(groupAt(sections, '装備品', '身に着けている').fields.slice(1))).toEqual([
      '試しの銃',
      '試しの 刀',
      ...emptySlots(5),
    ]);
    expect(valuesOf(groupAt(sections, 'アジト', '置いてある物').fields)).toEqual([
      '試しの銃',
      '試しの銃',
      ...emptySlots(8),
    ]);
  });

  it.each<{ name: string; expected: string; params: [string, Record<string, string>] }>([
    { name: 'ダメージはダメージの式', expected: '+{破壊力}+1', params: ['ダメージ', { damage: '破壊力+1' }] },
    {
      name: '必殺は特殊機能の最初の「必殺」のすぐ後ろの数',
      expected: '10',
      params: ['必殺', { notes: '超遠、必殺10、両手' }],
    },
  ])('$name（代表的な値）', ({ expected, params }) => {
    const actual = weaponFieldValueOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ name: string; expected: string; params: [string, Record<string, string>] }>([
    { name: 'ダメージが空の文字なら空の文字', expected: '', params: ['ダメージ', { damage: '' }] },
  ])('$name（境界値）', ({ expected, params }) => {
    const actual = weaponFieldValueOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ name: string; expected: string; params: [string, Record<string, string>] }>([
    { name: '命中は前後の空白を残して書かれたまま', expected: '　７ ', params: ['命中', { aim: '　７ ' }] },
    { name: '射程は書かれたまま', expected: ' 射撃 ', params: ['射程', { range: ' 射撃 ' }] },
    {
      name: '特殊機能は書かれたまま',
      expected: ' 爆発3, マヒ2\n両手 ',
      params: ['特殊機能', { notes: ' 爆発3, マヒ2\n両手 ' }],
    },
  ])('$name（間違えやすいケース）', ({ expected, params }) => {
    const actual = weaponFieldValueOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ expected: string; params: [string, Record<string, string>] }>([
    // 必殺の決まりのうち、特殊機能が「必殺」を含むことを破る
    { expected: '', params: ['必殺', { notes: '両手' }] },
  ])(
    '項目 $params.0 の値は、武器の表の行が定義の外の $params.1 なら初期値の空の文字（エラーケース）',
    ({ expected, params }) => {
      const actual = weaponFieldValueOf(...params);
      expect(actual).toBe(expected);
    }
  );
});

describe('カルマのセクション（サタスペの仕様書「カルマのセクション」「名称の改行と番号」）', () => {
  /** カルマの値の道筋。カルマ名と、異能と代償の 5 つずつの値 */
  const KARMA_VALUE_PATHS = [
    'name',
    'talent.name',
    'talent.use',
    'talent.target',
    'talent.judge',
    'talent.effect',
    'price.name',
    'price.use',
    'price.target',
    'price.judge',
    'price.effect',
  ];

  /**
   * 異能か代償の、全部の値が同じ値の形を作る。
   *
   * @param value 全部の値
   * @returns 異能か代償のシートのデータ
   */
  const partOf = (value: string) => ({ name: value, use: value, target: value, judge: value, effect: value });

  /**
   * カルマの表を渡した行だけにしたシートから、カルマのセクションのグループを作る。
   *
   * @param rows カルマの表の行
   * @returns カルマのセクションのグループ
   */
  const karmaGroupsOf = (rows: readonly unknown[]) =>
    sectionOf(gameDataOf(withValueAt('karma', rows)), 'カルマ').groups;

  /**
   * カルマの表を渡した行だけにしたシートから、カルマのセクションのグループの数を数える。
   *
   * @param rows カルマの表の行
   * @returns グループの数
   */
  const karmaGroupCountOf = (...rows: unknown[]): number => karmaGroupsOf(rows).length;

  /**
   * 道筋ごとに、その道筋だけに値のあるカルマの表の行を当てる組を作る。どの行もグループを 1 つ作る。
   *
   * @param value 道筋に置く値
   * @returns 組（道筋の順）
   */
  const karmaRowCasesWith = (value: string) =>
    KARMA_VALUE_PATHS.map((path) => ({ expected: 1, params: [sheetFrom({}, withValueAt(path, value))] }));

  /** 当てるカルマの表の行（代表的な値）。道筋ごとに、その道筋だけに値 `x` のある行 */
  const KARMA_TYPICAL_ROWS = karmaRowCasesWith('x');

  /** 当てるカルマの表の行（間違えやすいケース）。道筋ごとに、その道筋だけに空白だけの値のある行 */
  const KARMA_SPACE_ROWS = karmaRowCasesWith(' ');

  /**
   * 異能と代償に同じ値を持つカルマ 1 つのシートから、異能と代償の項目の値を取り出す。
   *
   * @param part 異能と代償のシートのデータ
   * @returns 異能と代償の項目の値
   */
  const karmaPartValuesOf = (part: Record<string, string>): string[] => {
    const [group] = karmaGroupsOf([{ name: '試しのカルマ', talent: part, price: part }]);
    return valuesOf(group.fields);
  };

  /**
   * 異能と代償の項目に同じ値が入る時の、2 つの項目の値を並べる。
   *
   * @param value 項目の値
   * @returns 異能と代償の項目の値
   */
  const talentAndPriceOf = (value: string): string[] => [value, value];

  it('空でない値のあるカルマごとにカルマ名のグループを作り、異能と代償の長文の項目を並べる', () => {
    const { groups } = sectionOf(gameDataOf(), 'カルマ');
    expect(groups.map((group) => ({ name: group.name, fields: group.fields }))).toEqual([
      {
        name: '架空のカルマ',
        fields: [
          noteField('異能', '架空の異能\n使用:常駐 対象:自分 判定:なし\n効果:架空の異能の効果'),
          noteField('代償', '架空の代償\n使用:常駐 対象:自分\n効果:架空の代償の効果'),
        ],
      },
    ]);
  });

  it('当てるカルマの値はカルマ名と異能と代償の 5 つずつの 11 で、値 x の行と空白だけの値の行は、どちらも値ごとの 1 行', () => {
    expect(KARMA_VALUE_PATHS).toHaveLength(11);
    expect(KARMA_TYPICAL_ROWS).toHaveLength(KARMA_VALUE_PATHS.length);
    expect(KARMA_SPACE_ROWS).toHaveLength(KARMA_VALUE_PATHS.length);
  });

  it.each(KARMA_TYPICAL_ROWS)(
    'カルマの表の行が $params なら、カルマのセクションに作るグループの数は $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = karmaGroupCountOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each(KARMA_SPACE_ROWS)(
    'カルマの表の行が $params なら、空白だけの値も空でない値なので、カルマのセクションに作るグループの数は $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = karmaGroupCountOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each([
    // 「空でない値がある」を破る
    { expected: 0, params: [{ name: '', talent: partOf(''), price: partOf('') }] },
  ])(
    'カルマの表の行が定義の外の $params なら、カルマのセクションに作るグループの数は $expected（エラーケース）',
    ({ expected, params }) => {
      const actual = karmaGroupCountOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<{ name: string; expected: string[]; params: [Record<string, string>] }>([
    {
      name: '全部の値がある異能と代償',
      expected: talentAndPriceOf('試しの異能\n使用:常駐 対象:自分 判定:なし\n効果:試しの効果'),
      params: [{ name: '試しの異能', use: '常駐', target: '自分', judge: 'なし', effect: '試しの効果' }],
    },
  ])('$name の値は仕様書の形（代表的な値）', ({ expected, params }) => {
    const actual = karmaPartValuesOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<{ name: string; expected: string[]; params: [Record<string, string>] }>([
    { name: '全部が空の文字の異能と代償', expected: talentAndPriceOf(''), params: [{}] },
  ])('$name の値は空の文字（境界値）', ({ expected, params }) => {
    const actual = karmaPartValuesOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<{ name: string; expected: string[]; params: [Record<string, string>] }>([
    {
      name: '名前と使用だけがある異能と代償',
      expected: talentAndPriceOf('試しの異能\n使用:常駐'),
      params: [{ name: '試しの異能', use: '常駐' }],
    },
    {
      name: '対象と判定だけがある異能と代償',
      expected: talentAndPriceOf('対象:自分 判定:なし'),
      params: [{ target: '自分', judge: 'なし' }],
    },
    {
      name: '使用と効果だけがある異能と代償',
      expected: talentAndPriceOf('使用:補助\n効果:試しの効果'),
      params: [{ use: '補助', effect: '試しの効果' }],
    },
    {
      name: '効果だけがある異能と代償',
      expected: talentAndPriceOf('効果:試しの効果'),
      params: [{ effect: '試しの効果' }],
    },
  ])(
    '$name の値は、空の値を名前と区切りごと省いた仕様書の形で、値の残らない行は作らない（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = karmaPartValuesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it('グループの名前はカルマ名の改行を空白にした名前で、カルマ名が空なら空の名前で、同じ名前にも番号を付けない', () => {
    const groups = karmaGroupsOf([
      { name: '試しの\nカルマ', talent: { name: 'a' } },
      { name: null, talent: { name: 'b' } },
      { name: '試しの カルマ', talent: { name: 'c' } },
    ]);
    expect(groups.map((group) => group.name)).toEqual(['試しの カルマ', '', '試しの カルマ']);
  });
});

describe('状態のセクション（サタスペの仕様書「状態のセクション」）', () => {
  it('グループ「基本」に 5 つのテキストの項目を仕様書の順に並べる', () => {
    const { groups } = sectionOf(gameDataOf(), '状態');
    expect(groups.map((group) => group.name)).toEqual(['基本']);
    expect(groups[0].fields).toEqual([
      textField('トラウマ', ''),
      textField('中毒', '架空の嗜好品'),
      textField('トリコ', ''),
      textField('SAN', ''),
      textField('クトゥルフ神話知識', ''),
    ]);
  });
});

describe('プロフィールのセクション（サタスペの仕様書「プロフィールのセクション」）', () => {
  /**
   * 趣味の名前を変えたキャラクターからゲームデータを作り、趣味の項目の値を取り出す。
   *
   * @param hobbies 趣味の名前
   * @returns 趣味の項目の値
   */
  const hobbyValueOf = (hobbies: readonly string[]): string =>
    fieldValueOf(groupAt(satasupeGameDataOf({ ...characterOf(), hobbies }), 'プロフィール', '基本'), '趣味');

  it('グループ「基本」に、仕様書の表の 17 の項目と参照元の 18 の項目を並べる', () => {
    const { groups } = sectionOf(gameDataOf(), 'プロフィール');
    expect(groups.map((group) => group.name)).toEqual(['基本']);
    expect(groups[0].fields).toEqual([
      textField('カナ', 'かくうのはこびや'),
      textField('プレイヤー', '架空のプレイヤー'),
      textField('チーム', '架空のチーム'),
      textField('表の顔', '架空の表の顔'),
      textField('盟約', '架空の盟約'),
      textField('階級', '架空の階級'),
      textField('故郷', '架空の島'),
      textField('性別', '女'),
      textField('年齢', '20'),
      textField('外見', '架空の外見'),
      textField('好きなもの', '架空の好きなもの'),
      textField('嫌いなもの', '架空の嫌いなもの'),
      textField('好みのタイプ', '架空の好みのタイプ'),
      textField('好きな映画', '架空の映画'),
      textField('言語', '日本語'),
      textField('趣味', 'アブノーマル、ハプニング'),
      noteField('メモ', '架空のメモ1行目\n架空のメモ2行目'),
      noteField('参照元', ''),
    ]);
  });

  it.each<{ expected: string; params: [string[]] }>([{ expected: 'イベント', params: [['イベント']] }])(
    '趣味の名前が $params.0 なら、趣味は空でない名前を「、」でつないだ $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = hobbyValueOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<{ expected: string; params: [string[]] }>([
    { expected: '', params: [['']] },
    { expected: '', params: [[]] },
  ])('趣味の名前が $params.0 なら、つなぐ名前がないので趣味は空の文字（境界値）', ({ expected, params }) => {
    const actual = hobbyValueOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ expected: string; params: [string[]] }>([
    { expected: 'イベント、ハプニング', params: [['イベント', '', 'ハプニング']] },
  ])(
    '趣味の名前が $params.0 なら、趣味は空の名前を区切りごと省いて「、」でつないだ $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = hobbyValueOf(...params);
      expect(actual).toBe(expected);
    }
  );
});
