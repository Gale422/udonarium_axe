// アリアンロッド2E のゲームデータの作り方の単体テスト。
// アリアンロッド2E のキャラクターと名前のあるスキルから、仕様書の順のセクションとグループと項目のゲームデータを作る処理を確かめる。
// 中身のないグループとセクションも除かずに返すことを確かめる。
import {
  fieldValueOf,
  type PieceField,
  type PieceFieldSettings,
  type PieceInnerGroup,
  type PieceResourceValues,
  type PieceSection,
} from '@axe/domain/character/import/sheet-import-piece-contents';
import type {
  Ar2eCharacter,
  Ar2eConnection,
  Ar2eGeis,
  Ar2eItem,
  Ar2eResources,
  Ar2eSkill,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { ar2eNamedSkillsOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-piece-contents';
import { ar2eGameDataOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-sheet-layout';
import { ar2eSkillDescriptionOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-skill-description';
import { ar2eCharacter, ar2eEquipment, ar2eSkill, emptyAr2eCharacter } from '@axe/testing/ar2e/ar2e-character-fixtures';

/** 仕様書のセクションの名前（仕様書の順） */
const SECTION_NAMES = [
  'リソース',
  '能力値',
  '判定',
  '戦闘',
  'スキル',
  '携行品・所持品',
  '誓約',
  'コネクション',
  'プロフィール',
];

/** グループをキャラクターの表の行から作るセクションの名前（仕様書の順） */
const ROW_GROUP_SECTION_NAMES = ['スキル', '誓約', 'コネクション'];

/** グループと項目の並びを仕様書が決めているセクションの名前（仕様書の順） */
const FIXED_SECTION_NAMES = ['リソース', '能力値', '判定', '戦闘', '携行品・所持品', 'プロフィール'];

/** HP と MP の項目の設定。最小値ベース 0 と増減でエフェクト */
const POINTS_SETTINGS: PieceFieldSettings = { min: 0, changeEffect: true };

/** ダイス数の項目の設定。単位 D */
const DICE_SETTINGS: PieceFieldSettings = { unit: 'D' };

/** ダイス数の項目の初期値 */
const DICE_INITIAL = '2';

/** 架空のキャラクターのシートのアドレス */
const BASE_SHEET_URL = 'https://example.com/ar2e/1';

/**
 * キャラクターから名前のあるスキルを選んでゲームデータを作る。
 *
 * @param character アリアンロッド2E のキャラクター。ないときはどの値も入った架空のキャラクター
 * @returns ゲームデータのセクション（作った順）
 */
const gameDataOf = (character: Ar2eCharacter = ar2eCharacter()): PieceSection[] =>
  ar2eGameDataOf(character, ar2eNamedSkillsOf(character));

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
 * 名前の項目を取り出す。
 *
 * @param fields 項目
 * @param name 項目の名前
 * @returns 項目
 * @throws {Error} その名前の項目がないとき
 */
const fieldOf = (fields: readonly PieceField[], name: string): PieceField => {
  const found = fields.find((field) => field.name === name);
  if (!found) throw new Error(`項目がない: ${name}`);
  return found;
};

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
 * 設定のないテキストの項目を作る。
 *
 * @param name 項目の名前
 * @param value 値
 * @param initial 初期値
 * @returns テキストの項目
 */
const textField = (name: string, value: string, initial = ''): PieceField => singleField('text', name, value, initial);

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
 * 初期値のないリソースの項目を、現在値と最大値に同じ値を入れて作る。
 *
 * @param name 項目の名前
 * @param value 現在値と最大値
 * @param settings 項目の設定
 * @returns リソースの項目
 */
const resourceField = (name: string, value: string, settings: PieceFieldSettings): PieceField => ({
  kind: 'resource',
  name,
  settings,
  initial: { current: '', max: '' },
  value: { current: value, max: value },
});

/**
 * 仕様書の表の行ごとに期待する項目を、グループの中の項目の位置で項目を見る組にする。名前は項目の名前。
 *
 * @param fields 期待する項目（仕様書の表の順）
 * @returns 表の行ごとの組（表の順）
 */
const rowCasesOf = (fields: readonly PieceField[]) =>
  fields.map((expected, index) => ({ name: expected.name, expected, params: [index] as const }));

describe('基本の項目（アリアンロッド2E の仕様書「基本の項目」）', () => {
  /** 架空のキャラクターと違うシートのアドレス */
  const SHEET_URL = 'https://example.com/ar2e/2';

  /**
   * キャラクターのシートのアドレスを変えてゲームデータを作り、プロフィールのグループ「基本」の最後の項目を取り出す。
   *
   * @param sheetUrl キャラクターのシートのアドレス
   * @returns プロフィールのグループ「基本」の最後の項目
   */
  const lastProfileFieldOf = (sheetUrl: string): PieceField | undefined =>
    groupAt(gameDataOf(ar2eCharacter({ sheetUrl })), 'プロフィール', '基本').fields.at(-1);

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

describe('スキルのタイミングの名前（アリアンロッド2E の仕様書「スキルのタイミングの名前」）', () => {
  it('スキルのグループの名前はタイミングの名前で、グループは並びにある名前を並びの順に置いた後ろに並びにない名前を文字コードの小さい順に置く', () => {
    const skills = ['P', 'パッシブ', '不明', 'M', 'セットアップ/メイキング'].map((timing, index) =>
      ar2eSkill({ name: `試しの技${index + 1}`, timing })
    );
    const { groups } = sectionOf(ar2eGameDataOf(ar2eCharacter(), skills), 'スキル');
    expect(groups.map((group) => [group.name, group.fields.map((field) => field.name)])).toEqual([
      ['セットアップ', ['試しの技5']],
      ['パッシブ', ['試しの技2']],
      ['M', ['試しの技4']],
      ['P', ['試しの技1']],
      ['不明', ['試しの技3']],
    ]);
  });
});

describe('キャラクターシートのゲームデータ（アリアンロッド2E の仕様書「キャラクターシートのゲームデータ」）', () => {
  /**
   * グループと項目の並びを仕様書が決めているセクションを、仕様書の順に取り出す。
   *
   * @param sections ゲームデータのセクション
   * @returns グループと項目の並びを仕様書が決めているセクション
   */
  const fixedSectionsOf = (sections: readonly PieceSection[]): PieceSection[] =>
    FIXED_SECTION_NAMES.map((name) => sectionOf(sections, name));

  it('セクションは仕様書の 9 つをちょうど仕様書の順に並べる', () => {
    expect(gameDataOf().map((section) => section.name)).toEqual(SECTION_NAMES);
  });

  it('どの値も空のキャラクターでも 9 つのセクションを仕様書の順に返し、スキルと誓約とコネクションのセクションはグループを持たない', () => {
    const sections = gameDataOf(emptyAr2eCharacter());
    expect(sections.map((section) => section.name)).toEqual(SECTION_NAMES);
    expect(ROW_GROUP_SECTION_NAMES.map((name) => sectionOf(sections, name).groups)).toEqual([[], [], []]);
  });

  it('どの値も空のキャラクターでも、グループと項目の並びを仕様書が決めているセクションは、値のあるキャラクターと同じ並びで作る', () => {
    const blank = fixedSectionsOf(gameDataOf(emptyAr2eCharacter()));
    expect(structureOf(blank)).toEqual(structureOf(fixedSectionsOf(gameDataOf())));
  });

  it('ポップアップ表示にするのはリソースのグループ「基本」だけで、テーブル表示にするセクションはない', () => {
    const sections = gameDataOf();
    expect(sections.filter((section) => section.settings?.table).map((section) => section.name)).toEqual([]);
    const popupPaths = sections.flatMap((section) =>
      section.groups.filter((group) => group.settings?.popup).map((group) => `${section.name}/${group.name}`)
    );
    expect(popupPaths).toEqual(['リソース/基本']);
  });
});

describe('リソースのセクション（アリアンロッド2E の仕様書「リソースのセクション」）', () => {
  /** 仕様書の表の行ごとの、架空のキャラクターの値を入れた項目（仕様書の表の順） */
  const RESOURCE_FIELDS: PieceField[] = [
    resourceField('HP', '40', POINTS_SETTINGS),
    resourceField('MP', '30', POINTS_SETTINGS),
    resourceField('フェイト', '5', { min: 0 }),
    textField('フェイト使用上限', '3', '{幸運}'),
    numberField('行動値', '9'),
    numberField('移動力', '12', '', { unit: 'm', min: 0 }),
    numberField('物理防御力', '8', '', { min: 0 }),
    numberField('魔法防御力', '4', '', { min: 0 }),
  ];

  /**
   * リソースの値を変えたキャラクターからゲームデータを作り、リソースのグループ「基本」を取り出す。
   *
   * @param changes 変えるリソースの値
   * @returns リソースのグループ「基本」
   */
  const resourceGroupWith = (changes: Partial<Ar2eResources>) => {
    const resources = { ...ar2eCharacter().resources, ...changes };
    return groupAt(gameDataOf(ar2eCharacter({ resources })), 'リソース', '基本');
  };

  it('グループ「基本」だけを持ち、ポップアップ表示にする', () => {
    const { groups } = sectionOf(gameDataOf(), 'リソース');
    expect(groups.map((group) => [group.name, group.settings])).toEqual([['基本', { popup: true }]]);
  });

  it('グループ「基本」の項目の数は仕様書の表の行の数', () => {
    expect(RESOURCE_FIELDS).toHaveLength(8);
    expect(groupAt(gameDataOf(), 'リソース', '基本').fields).toHaveLength(RESOURCE_FIELDS.length);
  });

  it.each(rowCasesOf(RESOURCE_FIELDS))(
    '$name は仕様書の表の行の位置に表の種別と設定と初期値で置き、値はキャラクターの値で、リソースは現在値と最大値に同じ値（代表的な値）',
    ({ expected, params }) => {
      const actual = groupAt(gameDataOf(), 'リソース', '基本').fields[params[0]];
      expect(actual).toEqual(expected);
    }
  );

  it.each<{ expected: PieceResourceValues; params: [Partial<Ar2eResources>] }>([
    { expected: { current: '+30', max: '+30' }, params: [{ hp: '+30' }] },
  ])(
    'HP の現在値と最大値は、キャラクターの HP が $params.0.hp のような書き方でも書かれたまま入る（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = resourceOf(resourceGroupWith(...params).fields, 'HP').value;
      expect(actual).toEqual(expected);
    }
  );

  it.each<{ expected: string; params: [Partial<Ar2eResources>] }>([{ expected: ' ', params: [{ fateLimit: ' ' }] }])(
    'フェイト使用上限は、キャラクターの値が空白だけでも空の文字でないので書かれたまま入る（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = fieldValueOf(resourceGroupWith(...params), 'フェイト使用上限');
      expect(actual).toBe(expected);
    }
  );

  it.each<{ expected: string; params: [Partial<Ar2eResources>] }>([
    // 「空の文字でない」を破る
    { expected: '{幸運}', params: [{ fateLimit: '' }] },
  ])(
    'フェイト使用上限は、キャラクターの値が定義の外の空の文字なら初期値の $expected（エラーケース）',
    ({ expected, params }) => {
      const actual = fieldValueOf(resourceGroupWith(...params), 'フェイト使用上限');
      expect(actual).toBe(expected);
    }
  );
});

describe('能力値のセクション（アリアンロッド2E の仕様書「能力値のセクション」）', () => {
  /** 仕様書の表の行を能力値ごとに並べた、架空のキャラクターの値を入れた項目（仕様書の順） */
  const ABILITY_FIELDS: PieceField[] = [
    numberField('筋力基本値', '11'),
    numberField('筋力', '1'),
    numberField('器用基本値', '12'),
    numberField('器用', '2'),
    numberField('敏捷基本値', '13'),
    numberField('敏捷', '3'),
    numberField('知力基本値', '14'),
    numberField('知力', '4'),
    numberField('感知基本値', '15'),
    numberField('感知', '5'),
    numberField('精神基本値', '16'),
    numberField('精神', '6'),
    numberField('幸運基本値', '17'),
    numberField('幸運', '7'),
  ];

  it('グループ「基本」だけを持つ', () => {
    expect(sectionOf(gameDataOf(), '能力値').groups.map((group) => group.name)).toEqual(['基本']);
  });

  it('グループ「基本」の項目の数は 7 つの能力値ごとの仕様書の表の 2 行', () => {
    expect(ABILITY_FIELDS).toHaveLength(14);
    expect(groupAt(gameDataOf(), '能力値', '基本').fields).toHaveLength(ABILITY_FIELDS.length);
  });

  it.each(rowCasesOf(ABILITY_FIELDS))(
    '$name は能力値の順と仕様書の表の行の位置に表の種別と設定と初期値で置き、値はキャラクターの値（代表的な値）',
    ({ expected, params }) => {
      const actual = groupAt(gameDataOf(), '能力値', '基本').fields[params[0]];
      expect(actual).toEqual(expected);
    }
  );
});

describe('判定のセクション（アリアンロッド2E の仕様書「判定のセクション」）', () => {
  /** 仕様書の判定の表の行。グループと〇〇と元の能力値と、架空のキャラクターのダイス数と固定値（仕様書の表の順） */
  const CHECK_ROWS = [
    { group: '能力値判定', name: '筋力判定', ability: '筋力', dice: '2', modifier: '4' },
    { group: '能力値判定', name: '器用判定', ability: '器用', dice: '2', modifier: '5' },
    { group: '能力値判定', name: '敏捷判定', ability: '敏捷', dice: '2', modifier: '6' },
    { group: '能力値判定', name: '知力判定', ability: '知力', dice: '2', modifier: '7' },
    { group: '能力値判定', name: '感知判定', ability: '感知', dice: '2', modifier: '8' },
    { group: '能力値判定', name: '精神判定', ability: '精神', dice: '2', modifier: '9' },
    { group: '能力値判定', name: '幸運判定', ability: '幸運', dice: '2', modifier: '10' },
    { group: '特殊な判定', name: 'トラップ探知', ability: '感知', dice: '2', modifier: '11' },
    { group: '特殊な判定', name: 'トラップ解除', ability: '器用', dice: '2', modifier: '12' },
    { group: '特殊な判定', name: '危険感知', ability: '感知', dice: '2', modifier: '13' },
    { group: '特殊な判定', name: 'エネミー識別', ability: '知力', dice: '2', modifier: '14' },
    { group: '特殊な判定', name: 'アイテム鑑定', ability: '知力', dice: '2', modifier: '15' },
    { group: '特殊な判定', name: '魔術判定', ability: '知力', dice: '3', modifier: '16' },
    { group: '特殊な判定', name: '呪歌判定', ability: '精神', dice: '2', modifier: '17' },
    { group: '特殊な判定', name: '錬金術判定', ability: '器用', dice: '2', modifier: '18' },
  ];

  /** 判定ごとの〇〇ダイスと〇〇の項目に、架空のキャラクターの値が入る組（仕様書の表の順） */
  const CHECK_FIELD_CASES = CHECK_ROWS.map((row) => ({
    name: row.name,
    expected: [
      numberField(`${row.name}ダイス`, row.dice, DICE_INITIAL, DICE_SETTINGS),
      textField(row.name, row.modifier, `{${row.ability}}`),
    ],
    params: [row.group, row.name] as const,
  }));

  /**
   * 判定ごとの〇〇ダイスと〇〇の項目に、どの値も空のキャラクターの値で初期値が入る組（仕様書の表の順）。
   * どの組も、〇〇ダイスの「10 進の数」と〇〇の「空の文字でない」を空の文字で破る
   */
  const CHECK_INITIAL_CASES = CHECK_ROWS.map((row) => ({
    name: row.name,
    expected: [DICE_INITIAL, `{${row.ability}}`],
    params: [row.group, row.name] as const,
  }));

  /**
   * 判定のセクションのグループから、判定の〇〇ダイスと〇〇の 2 つの項目を取り出す。
   *
   * @param sections ゲームデータのセクション
   * @param groupName グループの名前
   * @param checkName 〇〇の名前
   * @returns 〇〇ダイスの項目から並ぶ 2 つの項目
   * @throws {Error} 〇〇ダイスの項目がないとき
   */
  const checkFieldsOf = (sections: readonly PieceSection[], groupName: string, checkName: string): PieceField[] => {
    const { fields } = groupAt(sections, '判定', groupName);
    const diceIndex = fields.findIndex((field) => field.name === `${checkName}ダイス`);
    if (diceIndex < 0) throw new Error(`項目がない: ${groupName}/${checkName}ダイス`);
    return fields.slice(diceIndex, diceIndex + 2);
  };

  /**
   * 判定の表の 1 つのグループの判定ごとに、〇〇ダイスと〇〇の項目の名前を並べる。
   *
   * @param groupName グループの名前
   * @returns 項目の名前（仕様書の表の順）
   */
  const checkFieldNamesOf = (groupName: string): string[] =>
    CHECK_ROWS.filter((row) => row.group === groupName).flatMap((row) => [`${row.name}ダイス`, row.name]);

  it('グループは「能力値判定」と「特殊な判定」の順で、判定ごとに〇〇ダイスと〇〇の項目を判定の表の順に並べ、項目の数は表の 15 の判定の 2 つずつ', () => {
    expect(CHECK_ROWS).toHaveLength(15);
    const { groups } = sectionOf(gameDataOf(), '判定');
    expect(groups.map((group) => [group.name, group.fields.map((field) => field.name)])).toEqual([
      ['能力値判定', checkFieldNamesOf('能力値判定')],
      ['特殊な判定', checkFieldNamesOf('特殊な判定')],
    ]);
  });

  it.each(CHECK_FIELD_CASES)(
    '$name の〇〇ダイスは単位 D と初期値 2 の数値の項目で、〇〇は初期値が元の能力値の参照のテキストの項目で、値はキャラクターの値（代表的な値）',
    ({ expected, params }) => {
      const actual = checkFieldsOf(gameDataOf(), ...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each(CHECK_INITIAL_CASES)(
    '$name のダイス数と固定値が定義の外の空の文字なら、〇〇ダイスは初期値の 2 で、〇〇は初期値の元の能力値の参照（エラーケース）',
    ({ expected, params }) => {
      const actual = valuesOf(checkFieldsOf(gameDataOf(emptyAr2eCharacter()), ...params));
      expect(actual).toEqual(expected);
    }
  );
});

describe('戦闘のセクション（アリアンロッド2E の仕様書「戦闘のセクション」）', () => {
  /** 仕様書の表の行ごとの、架空のキャラクターの値を入れた項目（仕様書の表の順） */
  const BATTLE_FIELDS: PieceField[] = [
    numberField('命中ダイス', '2', DICE_INITIAL, DICE_SETTINGS),
    numberField('命中', '7'),
    numberField('攻撃ダイス', '2', DICE_INITIAL, DICE_SETTINGS),
    numberField('攻撃力', '20'),
    numberField('回避ダイス', '2', DICE_INITIAL, DICE_SETTINGS),
    numberField('回避', '6'),
    numberField('右手命中', '6'),
    numberField('右手攻撃力', '12'),
    numberField('左手命中', '5'),
    numberField('左手攻撃力', '8'),
  ];

  /**
   * 架空のキャラクターの命中と攻撃力と回避のダイス数を変えたキャラクターを作る。
   *
   * @param dice 3 つのダイス数
   * @returns アリアンロッド2E のキャラクター
   */
  const characterWithBattleDice = (dice: string): Ar2eCharacter => {
    const { battle } = ar2eCharacter();
    return ar2eCharacter({
      battle: {
        ...battle,
        accuracy: { ...battle.accuracy, dice },
        attack: { ...battle.attack, dice },
        evasion: { ...battle.evasion, dice },
      },
    });
  };

  /**
   * キャラクターからゲームデータを作り、戦闘のグループ「基本」の項目の値を取り出す。
   *
   * @param character アリアンロッド2E のキャラクター
   * @param name 項目の名前
   * @returns 項目の値
   */
  const battleValueOf = (character: Ar2eCharacter, name: string): string =>
    fieldValueOf(groupAt(gameDataOf(character), '戦闘', '基本'), name);

  it('グループ「基本」だけを持つ', () => {
    expect(sectionOf(gameDataOf(), '戦闘').groups.map((group) => group.name)).toEqual(['基本']);
  });

  it('グループ「基本」の項目の数は仕様書の表の行の数', () => {
    expect(BATTLE_FIELDS).toHaveLength(10);
    expect(groupAt(gameDataOf(), '戦闘', '基本').fields).toHaveLength(BATTLE_FIELDS.length);
  });

  it.each(rowCasesOf(BATTLE_FIELDS))(
    '$name は仕様書の表の行の位置に表の種別と設定と初期値で置き、値はキャラクターの値（代表的な値）',
    ({ expected, params }) => {
      const actual = groupAt(gameDataOf(), '戦闘', '基本').fields[params[0]];
      expect(actual).toEqual(expected);
    }
  );

  it.each<{ expected: string; params: Parameters<typeof battleValueOf> }>([
    { expected: '3', params: [characterWithBattleDice('3'), '命中ダイス'] },
    { expected: '3', params: [characterWithBattleDice('3'), '攻撃ダイス'] },
    { expected: '3', params: [characterWithBattleDice('3'), '回避ダイス'] },
  ])(
    '$params.1 の値は、キャラクターのダイス数が初期値と違う $expected なら $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = battleValueOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<{ expected: string; params: Parameters<typeof battleValueOf> }>([
    // 「10 進の数」を破る（空の文字）
    { expected: DICE_INITIAL, params: [characterWithBattleDice(''), '命中ダイス'] },
    // 「10 進の数」を破る（空の文字）
    { expected: DICE_INITIAL, params: [characterWithBattleDice(''), '攻撃ダイス'] },
    // 「10 進の数」を破る（空の文字）
    { expected: DICE_INITIAL, params: [characterWithBattleDice(''), '回避ダイス'] },
  ])(
    '$params.1 の値は、キャラクターのダイス数が定義の外の空の文字なら初期値の $expected（エラーケース）',
    ({ expected, params }) => {
      const actual = battleValueOf(...params);
      expect(actual).toBe(expected);
    }
  );
});

describe('スキルのセクション（アリアンロッド2E の仕様書「スキルのセクション」）', () => {
  /**
   * 架空のキャラクターのスキルの表から、名前のスキルを取り出す。
   *
   * @param name スキル名
   * @returns スキルの表の 1 行
   * @throws {Error} そのスキルがないとき
   */
  const baseSkillNamed = (name: string): Ar2eSkill => {
    const found = ar2eCharacter().skills.find((skill) => skill.name === name);
    if (!found) throw new Error(`スキルがない: ${name}`);
    return found;
  };

  /**
   * 架空のキャラクターの名前のスキルの、スキル名とスキルの説明の長文の項目を作る。
   *
   * @param name スキル名
   * @returns スキルの項目
   */
  const baseSkillField = (name: string): PieceField => noteField(name, ar2eSkillDescriptionOf(baseSkillNamed(name)));

  it('名前のあるスキルを、タイミングの名前のグループに、スキル名とスキルの説明の設定のない長文の項目で、シートの順に置く', () => {
    expect(sectionOf(gameDataOf(), 'スキル').groups).toEqual([
      { name: 'セットアップ', fields: [baseSkillField('試しの構え')] },
      { name: 'メジャー', fields: [baseSkillField('試しの術'), baseSkillField('試しの一撃')] },
      { name: 'パッシブ', fields: [baseSkillField('試しの知恵')] },
    ]);
  });

  it('スキルは渡した名前のあるスキルを使い、キャラクターのスキルの表は読まない', () => {
    const skill = ar2eSkill({ name: '試しの別の術', timing: 'マイナー' });
    expect(sectionOf(ar2eGameDataOf(ar2eCharacter(), [skill]), 'スキル').groups).toEqual([
      { name: 'マイナー', fields: [noteField('試しの別の術', ar2eSkillDescriptionOf(skill))] },
    ]);
  });

  it.each<{ name: string; expected: string[]; params: [Ar2eSkill[]] }>([
    {
      name: '前後に空白があり「/」を含むスキル名',
      expected: [' 試し/の術 '],
      params: [[ar2eSkill({ name: ' 試し/の術 ', timing: 'メジャー' })]],
    },
    {
      name: '同じ名前の 2 つのスキル',
      expected: ['試しの術', '試しの術'],
      params: [
        [
          ar2eSkill({ name: '試しの術', timing: 'メジャー' }),
          ar2eSkill({ name: '試しの術', timing: 'メジャー', cost: '1' }),
        ],
      ],
    },
  ])(
    '$name の項目の名前は、スキル名を書かれたまま使い、同じ名前にも番号を付けない（間違えやすいケース）',
    ({ expected, params }) => {
      const { groups } = sectionOf(ar2eGameDataOf(ar2eCharacter(), ...params), 'スキル');
      const actual = groups.flatMap((group) => group.fields.map((field) => field.name));
      expect(actual).toEqual(expected);
    }
  );
});

describe('携行品・所持品のセクション（アリアンロッド2E の仕様書「携行品・所持品のセクション」）', () => {
  /** 仕様書の表の行ごとの、架空のキャラクターの値を入れた項目（仕様書の表の順） */
  const BELONGINGS_FIELDS: PieceField[] = [
    numberField('所持金', '100', '', { unit: 'G' }),
    noteField('携行品・所持品の内容', '試しのポーション\n試しの薬草[重量:1][価格:10][効果・備考など:試しの効果]'),
  ];

  /**
   * 所持品の表の 1 行を作る。書かない値は空の文字にする。
   *
   * @param values 書く値
   * @returns 所持品の表の 1 行
   */
  const itemOf = (values: Partial<Ar2eItem>): Ar2eItem => ({ name: '', weight: '', price: '', notes: '', ...values });

  /** どの値もある所持品 */
  const HERB = itemOf({ name: '試しの薬草', weight: '1', price: '10', notes: '試しの効果' });

  /** どの値もある所持品の文 */
  const HERB_LINE = '試しの薬草[重量:1][価格:10][効果・備考など:試しの効果]';

  /** どの値もある、もう 1 つの所持品 */
  const SWORD = itemOf({ name: '試しの剣', weight: '3', price: '200', notes: '試しの武器' });

  /** どの値もある、もう 1 つの所持品の文 */
  const SWORD_LINE = '試しの剣[重量:3][価格:200][効果・備考など:試しの武器]';

  /** 携行品・所持品の内容の組。名前と、期待値と、書かれた内容と所持品の表 */
  interface ContentCase {
    readonly name: string;
    readonly expected: string;
    readonly params: [string, Ar2eItem[]];
  }

  /**
   * 携行品・所持品を変えたキャラクターからゲームデータを作り、携行品・所持品の内容の値を取り出す。
   *
   * @param content 携行品・所持品に書かれた内容
   * @param items 所持品の表の全部の行
   * @returns 携行品・所持品の内容の値
   */
  const contentOf = (content: string, items: readonly Ar2eItem[]): string => {
    const character = ar2eCharacter({ belongings: { money: '100', content, items } });
    return fieldValueOf(groupAt(gameDataOf(character), '携行品・所持品', '基本'), '携行品・所持品の内容');
  };

  it('グループ「基本」だけを持つ', () => {
    expect(sectionOf(gameDataOf(), '携行品・所持品').groups.map((group) => group.name)).toEqual(['基本']);
  });

  it('グループ「基本」の項目の数は仕様書の表の行の数', () => {
    expect(BELONGINGS_FIELDS).toHaveLength(2);
    expect(groupAt(gameDataOf(), '携行品・所持品', '基本').fields).toHaveLength(BELONGINGS_FIELDS.length);
  });

  it.each(rowCasesOf(BELONGINGS_FIELDS))(
    '$name は仕様書の表の行の位置に表の種別と設定と初期値で置き、値はキャラクターの値から作る（代表的な値）',
    ({ expected, params }) => {
      const actual = groupAt(gameDataOf(), '携行品・所持品', '基本').fields[params[0]];
      expect(actual).toEqual(expected);
    }
  );

  it.each<ContentCase>([
    {
      name: '書かれた内容と所持品',
      expected: `試しのポーション\n${HERB_LINE}`,
      params: ['試しのポーション', [HERB]],
    },
    { name: '所持品の表だけ', expected: `${HERB_LINE}\n${SWORD_LINE}`, params: ['', [HERB, SWORD]] },
    { name: '書かれた内容だけ', expected: '試しのポーション', params: ['試しのポーション', []] },
  ])(
    '$name の内容は、書かれた内容の行の後ろに所持品ごとの仕様書の形の行を改行でつないだ文（代表的な値）',
    ({ expected, params }) => {
      const actual = contentOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<ContentCase>([{ name: '書かれた内容も所持品もない', expected: '', params: ['', []] }])(
    '$name の内容は空の文字（境界値）',
    ({ expected, params }) => {
      const actual = contentOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<ContentCase>([
    { name: '名称が空で重量が「1」の所持品', expected: '[重量:1]', params: ['', [itemOf({ weight: '1' })]] },
    { name: '名称だけの所持品', expected: '試しの薬草', params: ['', [itemOf({ name: '試しの薬草' })]] },
    {
      name: '改行のある書かれた内容と所持品',
      expected: '試しのポーション\n試しの剣\n試しの薬草',
      params: ['試しのポーション\n試しの剣', [itemOf({ name: '試しの薬草' })]],
    },
  ])(
    '$name の内容は、空の値を名前と区切りごと省き、書かれた内容を書かれたまま置いた文（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = contentOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<ContentCase>([
    // 「空でない所持品」を破る（どの値も空の所持品）
    {
      name: '間にどの値も空の所持品のある所持品の表',
      expected: `${HERB_LINE}\n${SWORD_LINE}`,
      params: ['', [HERB, itemOf({}), SWORD]],
    },
  ])('定義の外の $name の内容は、空の所持品の行を作らない（エラーケース）', ({ expected, params }) => {
    const actual = contentOf(...params);
    expect(actual).toBe(expected);
  });
});

describe('誓約のセクション（アリアンロッド2E の仕様書「誓約のセクション」）', () => {
  /** 仕様書の表の行ごとの、架空のキャラクターの誓約「試しの誓い」の値を入れた項目（仕様書の表の順） */
  const GEIS_FIELDS: PieceField[] = [numberField('成長点', '1'), noteField('恩恵・束縛など', '試しの束縛')];

  /**
   * 誓約の表の 1 行を作る。書かない値は空の文字にする。
   *
   * @param values 書く値
   * @returns 誓約の表の 1 行
   */
  const geisOf = (values: Partial<Ar2eGeis>): Ar2eGeis => ({ name: '', growth: '', note: '', ...values });

  /**
   * 誓約の表を変えたキャラクターからゲームデータを作り、誓約のセクションのグループを取り出す。
   *
   * @param geises 誓約の表の全部の行
   * @returns 誓約のセクションのグループ
   */
  const geisGroupsOf = (geises: readonly Ar2eGeis[]): PieceSection['groups'] =>
    sectionOf(gameDataOf(ar2eCharacter({ geises })), '誓約').groups;

  /**
   * 誓約の表を変えたキャラクターからゲームデータを作り、誓約のセクションのグループの数を数える。
   *
   * @param geises 誓約の表の全部の行
   * @returns グループの数
   */
  const geisGroupCountOf = (...geises: Ar2eGeis[]): number => geisGroupsOf(geises).length;

  it('架空のキャラクターの誓約の表のうち、空でない値のある行だけをグループにする', () => {
    expect(geisGroupsOf(ar2eCharacter().geises).map((group) => group.name)).toEqual(['試しの誓い']);
  });

  it('グループの項目の数は仕様書の表の行の数', () => {
    expect(GEIS_FIELDS).toHaveLength(2);
    expect(groupAt(gameDataOf(), '誓約', '試しの誓い').fields).toHaveLength(GEIS_FIELDS.length);
  });

  it.each(rowCasesOf(GEIS_FIELDS))(
    '$name は仕様書の表の行の位置に表の種別と設定と初期値で置き、値はキャラクターの値（代表的な値）',
    ({ expected, params }) => {
      const actual = groupAt(gameDataOf(), '誓約', '試しの誓い').fields[params[0]];
      expect(actual).toEqual(expected);
    }
  );

  it.each([
    { expected: 1, params: [geisOf({ name: '試しの誓い' })] },
    { expected: 1, params: [geisOf({ growth: '1' })] },
    { expected: 1, params: [geisOf({ note: '試しの束縛' })] },
  ])('誓約の行が $params.0 なら、作るグループの数は $expected（代表的な値）', ({ expected, params }) => {
    const actual = geisGroupCountOf(...params);
    expect(actual).toBe(expected);
  });

  it.each([{ expected: 1, params: [geisOf({ name: ' ' })] }])(
    '誓約の行が $params.0 なら、空白だけの値も空でない値なので、作るグループの数は $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = geisGroupCountOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each([
    // 「空でない値がある」を破る
    { expected: 0, params: [geisOf({})] },
  ])('誓約の行が定義の外の $params.0 なら、作るグループの数は $expected（エラーケース）', ({ expected, params }) => {
    const actual = geisGroupCountOf(...params);
    expect(actual).toBe(expected);
  });

  it('グループはシートの順に置き、名前は誓約の名前を書かれたまま使い、名前が空の行もグループにし、同じ名前に番号を付けない', () => {
    const groups = geisGroupsOf([
      geisOf({ name: '試しの誓いB', growth: '1' }),
      geisOf({ growth: '2' }),
      geisOf({}),
      geisOf({ name: ' 試しの誓いA ', note: '試しの束縛' }),
      geisOf({ name: ' 試しの誓いA ', growth: '3' }),
    ]);
    expect(groups.map((group) => group.name)).toEqual(['試しの誓いB', '', ' 試しの誓いA ', ' 試しの誓いA ']);
  });
});

describe('コネクションのセクション（アリアンロッド2E の仕様書「コネクションのセクション」）', () => {
  /** 仕様書の表の行ごとの、架空のキャラクターのコネクション「試しの友」の値を入れた項目（仕様書の表の順） */
  const CONNECTION_FIELDS: PieceField[] = [textField('関係', '友人'), textField('備考', '試しの備考')];

  /**
   * コネクションの表の 1 行を作る。書かない値は空の文字にする。
   *
   * @param values 書く値
   * @returns コネクションの表の 1 行
   */
  const connectionOf = (values: Partial<Ar2eConnection>): Ar2eConnection => ({
    name: '',
    relation: '',
    note: '',
    ...values,
  });

  /**
   * コネクションの表を変えたキャラクターからゲームデータを作り、コネクションのセクションのグループを取り出す。
   *
   * @param connections コネクションの表の全部の行
   * @returns コネクションのセクションのグループ
   */
  const connectionGroupsOf = (connections: readonly Ar2eConnection[]): PieceSection['groups'] =>
    sectionOf(gameDataOf(ar2eCharacter({ connections })), 'コネクション').groups;

  /**
   * コネクションの表を変えたキャラクターからゲームデータを作り、コネクションのセクションのグループの数を数える。
   *
   * @param connections コネクションの表の全部の行
   * @returns グループの数
   */
  const connectionGroupCountOf = (...connections: Ar2eConnection[]): number => connectionGroupsOf(connections).length;

  it('架空のキャラクターのコネクションの表のうち、空でない値のある行だけをグループにする', () => {
    expect(connectionGroupsOf(ar2eCharacter().connections).map((group) => group.name)).toEqual(['試しの友']);
  });

  it('グループの項目の数は仕様書の表の行の数', () => {
    expect(CONNECTION_FIELDS).toHaveLength(2);
    expect(groupAt(gameDataOf(), 'コネクション', '試しの友').fields).toHaveLength(CONNECTION_FIELDS.length);
  });

  it.each(rowCasesOf(CONNECTION_FIELDS))(
    '$name は仕様書の表の行の位置に表の種別と設定と初期値で置き、値はキャラクターの値（代表的な値）',
    ({ expected, params }) => {
      const actual = groupAt(gameDataOf(), 'コネクション', '試しの友').fields[params[0]];
      expect(actual).toEqual(expected);
    }
  );

  it.each([
    { expected: 1, params: [connectionOf({ name: '試しの友' })] },
    { expected: 1, params: [connectionOf({ relation: '友人' })] },
    { expected: 1, params: [connectionOf({ note: '試しの備考' })] },
  ])('コネクションの行が $params.0 なら、作るグループの数は $expected（代表的な値）', ({ expected, params }) => {
    const actual = connectionGroupCountOf(...params);
    expect(actual).toBe(expected);
  });

  it.each([{ expected: 1, params: [connectionOf({ name: ' ' })] }])(
    'コネクションの行が $params.0 なら、空白だけの値も空でない値なので、作るグループの数は $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = connectionGroupCountOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each([
    // 「空でない値がある」を破る
    { expected: 0, params: [connectionOf({})] },
  ])(
    'コネクションの行が定義の外の $params.0 なら、作るグループの数は $expected（エラーケース）',
    ({ expected, params }) => {
      const actual = connectionGroupCountOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it('グループはシートの順に置き、名前は相手の名前を書かれたまま使い、名前が空の行もグループにし、同じ名前に番号を付けない', () => {
    const groups = connectionGroupsOf([
      connectionOf({ name: '試しの友B', relation: '友人' }),
      connectionOf({ relation: '師匠' }),
      connectionOf({}),
      connectionOf({ name: ' 試しの友A ', note: '試しの備考' }),
      connectionOf({ name: ' 試しの友A ', relation: '家族' }),
    ]);
    expect(groups.map((group) => group.name)).toEqual(['試しの友B', '', ' 試しの友A ', ' 試しの友A ']);
  });
});

describe('プロフィールのセクション（アリアンロッド2E の仕様書「プロフィールのセクション」）', () => {
  /** 仕様書の表の行と参照元の、架空のキャラクターの値を入れた項目（仕様書の表の順の後ろに参照元） */
  const PROFILE_FIELDS: PieceField[] = [
    textField('PL', '試しのPL'),
    numberField('CL', '5', '', { min: 1 }),
    textField('種族', 'ヒューリン'),
    textField('性別', '女'),
    textField('年齢', '18'),
    textField('メインクラス', 'メイジ'),
    textField('サポートクラス', 'サモナー'),
    textField('称号クラス', '試しの称号'),
    textField('所属ギルド', '試しのギルド'),
    noteField('容姿・経歴・その他メモ', '試しのメモ'),
    noteField('参照元', BASE_SHEET_URL),
  ];

  it('グループ「基本」だけを持つ', () => {
    expect(sectionOf(gameDataOf(), 'プロフィール').groups.map((group) => group.name)).toEqual(['基本']);
  });

  it('グループ「基本」の項目の数は仕様書の表の行の数と参照元の 1 つ', () => {
    expect(PROFILE_FIELDS).toHaveLength(11);
    expect(groupAt(gameDataOf(), 'プロフィール', '基本').fields).toHaveLength(PROFILE_FIELDS.length);
  });

  it.each(rowCasesOf(PROFILE_FIELDS))(
    '$name は仕様書の表の行の位置に表の種別と設定と初期値で置き、値はキャラクターの値（代表的な値）',
    ({ expected, params }) => {
      const actual = groupAt(gameDataOf(), 'プロフィール', '基本').fields[params[0]];
      expect(actual).toEqual(expected);
    }
  );
});

describe('キャラクター保管所の「CL」を含む装備の値（アリアンロッド2E の仕様書「キャラクター保管所の「CL」を含む装備の値」）', () => {
  /** 装備の表に「CL」を含む欄のある架空のキャラクター。5 つの項目のどれにもつなぐ欄がある */
  const CL_CHARACTER = ar2eCharacter({
    equipment: ar2eEquipment({
      right: { attack: 'CL+8' },
      left: { attack: 'CL+3' },
      head: { magicalDefense: 'CL×2' },
      body: { physicalDefense: 'CL' },
    }),
  });

  /** 装備の表の欄をつなぐ項目 */
  interface ClItem {
    readonly section: string;
    readonly name: string;
    /** 「CL」を含む欄のある架空のキャラクターでつないだ値 */
    readonly formula: string;
    /** 架空のキャラクターの合計 */
    readonly total: string;
    /** つないだ値がないときの数値の項目の、仕様書の設定 */
    readonly settings: PieceFieldSettings;
  }

  /** 仕様書の表の 5 つの項目（仕様書の表の順） */
  const CL_ITEMS: ClItem[] = [
    { section: '戦闘', name: '右手攻撃力', formula: '12+{CL}+8', total: '12', settings: {} },
    { section: '戦闘', name: '左手攻撃力', formula: '8+{CL}+3', total: '8', settings: {} },
    { section: '戦闘', name: '攻撃力', formula: '20+{CL}+8+{CL}+3', total: '20', settings: {} },
    { section: 'リソース', name: '物理防御力', formula: '8+{CL}', total: '8', settings: { min: 0 } },
    { section: 'リソース', name: '魔法防御力', formula: '4+{CL}*2', total: '4', settings: { min: 0 } },
  ];

  /** つないだ値が入る組（仕様書の表の順） */
  const JOINED_CASES = CL_ITEMS.map((item) => ({
    name: item.name,
    expected: textField(item.name, item.formula),
    params: [CL_CHARACTER, item.section, item.name] as const,
  }));

  /**
   * 「CL」を含む欄のない架空のキャラクターで、合計が入る組（仕様書の表の順）。
   * どの組も「「CL」を含む欄がある」をどの欄も空の装備の表で破る
   */
  const NOT_JOINED_CASES = CL_ITEMS.map((item) => ({
    name: item.name,
    expected: numberField(item.name, item.total, '', item.settings),
    params: [ar2eCharacter(), item.section, item.name] as const,
  }));

  /**
   * キャラクターからゲームデータを作り、セクションのグループ「基本」の項目を取り出す。
   *
   * @param character アリアンロッド2E のキャラクター
   * @param sectionName セクションの名前
   * @param fieldName 項目の名前
   * @returns 項目
   */
  const basicFieldOf = (character: Ar2eCharacter, sectionName: string, fieldName: string): PieceField =>
    fieldOf(groupAt(gameDataOf(character), sectionName, '基本').fields, fieldName);

  it('当てる項目は仕様書の表の 5 つの項目を表の順に並べたもの', () => {
    expect(CL_ITEMS.map((item) => item.name)).toEqual([
      '右手攻撃力',
      '左手攻撃力',
      '攻撃力',
      '物理防御力',
      '魔法防御力',
    ]);
  });

  it.each(JOINED_CASES)(
    '$name は、つなぐ欄に「CL」を含む欄があれば、合計の後ろに欄をつないだ値の設定のないテキストの項目（代表的な値）',
    ({ expected, params }) => {
      const actual = basicFieldOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each(NOT_JOINED_CASES)(
    '$name は、「CL」を含む欄がなければ、合計を値にした仕様書の設定の数値の項目（エラーケース）',
    ({ expected, params }) => {
      const actual = basicFieldOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});
