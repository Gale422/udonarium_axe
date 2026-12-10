// 神我狩のゲームデータの作り方の単体テスト。
// 神我狩のキャラクターと表の名前のある行から、仕様書の順のセクションとグループと項目のゲームデータを作る処理を確かめる。
// 中身のないグループとセクションを除くのはコマの中身の出し方なので、ここでは除かずに返すことを確かめる。
import {
  fieldValueOf,
  type PieceField,
  type PieceFieldSettings,
  type PieceGroup,
  type PieceSection,
} from '@axe/domain/character/import/sheet-import-piece-contents';
import type {
  KamigakariCharacter,
  KamigakariProfile,
  KamigakariWeapon,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import {
  type KamigakariNamedRows,
  kamigakariNamedRowsOf,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-contents';
import { kamigakariGameDataOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-sheet-layout';
import {
  ARMS_TABLE_COLUMNS,
  charasheetKamigakariCharacterOf,
  CONNECTION_TABLE_COLUMNS,
  ITEM_TABLE_COLUMNS,
  kamigakariCharasheet,
  SKILL_TABLE_COLUMNS,
} from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';
import { type SheetChange, withTable } from '@axe/testing/sheet-import/sheet-changes';

/** 仕様書のセクションの名前（仕様書の順） */
const SECTION_NAMES = [
  'リソース',
  '能力値',
  '戦闘能力値',
  '武器',
  '特性とタレント',
  '所持品',
  'コネクション',
  'プロフィール',
];

/** 架空のシートのシートの番号から作る、表示画面のアドレス */
const SHEET_URL = 'https://charasheet.vampire-blood.net/1234567';

/** どの表にも名前のある行がない、表の名前のある行 */
const NO_ROWS: KamigakariNamedRows = { weapons: [], talents: [], items: [], connections: [] };

/** 能力値ごとの、どれも違う能力基本値と判定値 */
const DISTINCT_ABILITIES: KamigakariCharacter['abilities'] = {
  body: { base: '11', check: '12' },
  agility: { base: '13', check: '14' },
  intellect: { base: '15', check: '16' },
  spirit: { base: '17', check: '18' },
  luck: { base: '19', check: '20' },
};

/** 値を 1 つ当てて、項目の値を見る組 */
interface WordCase {
  /** 項目の値 */
  readonly expected: string;
  /** 当てる値 */
  readonly params: readonly [string];
}

/** 名前と言葉を当てて、2 つを並べた項目の値を見る組 */
interface NameAndWordCase {
  /** 項目の値 */
  readonly expected: string;
  /** 当てる名前と言葉 */
  readonly params: readonly [string, string];
}

/** 武器と所持品の行の名前を当てて、2 つのセクションのグループの名前を見る組 */
interface NameNumberCase {
  /** 武器のセクションと所持品のセクションのグループの名前 */
  readonly expected: { readonly weapons: readonly string[]; readonly items: readonly string[] };
  /** 当てる武器と所持品の行の名前 */
  readonly params: readonly [readonly string[], readonly string[]];
}

/** 行の名前を当てて、名前の並びを見る組 */
interface NamesCase {
  /** 名前の並び */
  readonly expected: readonly string[];
  /** 当てる行の名前 */
  readonly params: readonly [readonly string[]];
}

/**
 * 架空のシートに変える道具をかけて、キャラクターに読む。
 *
 * @param changes 変える道具
 * @returns 神我狩のキャラクター
 */
const characterOf = (...changes: SheetChange[]): KamigakariCharacter =>
  charasheetKamigakariCharacterOf(kamigakariCharasheet(...changes));

/**
 * キャラクターから表の名前のある行を選んで、ゲームデータを作る。
 *
 * @param character 神我狩のキャラクター
 * @returns ゲームデータのセクション（作った順）
 */
const gameDataOfCharacter = (character: KamigakariCharacter): PieceSection[] =>
  kamigakariGameDataOf(character, kamigakariNamedRowsOf(character));

/**
 * 架空のシートに変える道具をかけて、ゲームデータを作る。
 *
 * @param changes 変える道具
 * @returns ゲームデータのセクション（作った順）
 */
const gameDataOf = (...changes: SheetChange[]): PieceSection[] => gameDataOfCharacter(characterOf(...changes));

/**
 * 表を、名前の列だけに値のある行にする道具を作る。
 *
 * @param columns 表の列（名前の列が最初）
 * @param names 行の名前（表の順）
 * @returns シートのデータを変える道具
 */
const withNamedRows = (columns: readonly string[], names: readonly string[]): SheetChange =>
  withTable(
    columns,
    names.map((name) => [name])
  );

/**
 * 表の列のほかの全部の項目の値を空の文字にする。
 *
 * @param sheet 変えるシートのデータ
 */
const withBlankValues: SheetChange = (sheet) => {
  for (const key of Object.keys(sheet)) if (!Array.isArray(sheet[key])) sheet[key] = '';
};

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
 * ゲームデータのセクションの中の、名前のグループを取り出す。
 *
 * @param sections ゲームデータのセクション
 * @param sectionName セクションの名前
 * @param groupName グループの名前
 * @returns グループ
 * @throws {Error} セクションかグループがないとき
 */
const groupAt = (sections: readonly PieceSection[], sectionName: string, groupName: string): PieceGroup => {
  const found = sectionOf(sections, sectionName).groups.find((group) => group.name === groupName);
  if (!found) throw new Error(`グループがない: ${sectionName}/${groupName}`);
  return found;
};

/**
 * ゲームデータのセクションのグループの名前を並べる。
 *
 * @param sections ゲームデータのセクション
 * @param sectionName セクションの名前
 * @returns グループの名前（セクションの順）
 */
const groupNamesOf = (sections: readonly PieceSection[], sectionName: string): string[] =>
  sectionOf(sections, sectionName).groups.map((group) => group.name);

/**
 * セクションのグループの名前と項目を並べる。
 *
 * @param section セクション
 * @returns グループごとの名前と項目
 */
const groupContentsOf = (section: PieceSection) =>
  section.groups.map((group) => ({ name: group.name, fields: group.fields }));

/**
 * セクションの組み方（セクションとグループと項目の名前）を並べる。
 *
 * @param section セクション
 * @returns セクションの名前と、グループごとのグループの名前と項目の名前の並び
 */
const sectionStructureOf = (section: PieceSection) => [
  section.name,
  section.groups.map((group) => [group.name, group.fields.map((field) => field.name)]),
];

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
 * 武器のグループの 9 つのテキストの項目を仕様書の順に作る。用法の初期値は片手で、ほかの項目の初期値は空の文字。
 *
 * @param equipped 装備の値
 * @param grip 用法の値
 * @param category カテゴリの値
 * @param range 距離の値
 * @param target 対象の値
 * @param resist 抵抗時の値
 * @param accuracy 命中値の値
 * @param damage ダメージ値の値
 * @param notes 備考の値
 * @returns 武器のグループの項目（仕様書の順）
 */
const weaponFieldsOf = (
  equipped: string,
  grip: string,
  category: string,
  range: string,
  target: string,
  resist: string,
  accuracy: string,
  damage: string,
  notes: string
): PieceField[] => [
  textField('装備', equipped),
  singleField('text', '用法', grip, '片手'),
  textField('カテゴリ', category),
  textField('距離', range),
  textField('対象', target),
  textField('抵抗時', resist),
  textField('命中値', accuracy),
  textField('ダメージ値', damage),
  textField('備考', notes),
];

describe('キャラクターシートのゲームデータ（神我狩の仕様書「キャラクターシートのゲームデータ」）', () => {
  it('セクションは仕様書の 8 つをちょうど仕様書の順に並べる', () => {
    expect(gameDataOf().map((section) => section.name)).toEqual(SECTION_NAMES);
  });

  it('表の名前のある行がどれもなければ、キャラクターの表の行によらず 8 つのセクションを仕様書の順に返し、武器と所持品とコネクションのセクションはグループを持たず、特性とタレントのセクションは項目のないグループ「基本」だけを持つ', () => {
    const sections = kamigakariGameDataOf(characterOf(), NO_ROWS);
    expect(sections.map((section) => section.name)).toEqual(SECTION_NAMES);
    expect(
      ['武器', '特性とタレント', '所持品', 'コネクション'].map((name) => sectionStructureOf(sectionOf(sections, name)))
    ).toEqual([
      ['武器', []],
      ['特性とタレント', [['基本', []]]],
      ['所持品', []],
      ['コネクション', []],
    ]);
  });

  it('テーブル表示にするのは武器とコネクションのセクションだけで、ポップアップ表示にするのはリソースのグループ「基本」だけ', () => {
    const sections = gameDataOf();
    expect(sections.filter((section) => section.settings?.table).map((section) => section.name)).toEqual([
      '武器',
      'コネクション',
    ]);
    const popupPaths = sections.flatMap((section) =>
      section.groups.filter((group) => group.settings?.popup).map((group) => `${section.name}/${group.name}`)
    );
    expect(popupPaths).toEqual(['リソース/基本']);
  });

  it('シートに値のない項目も、値のあるシートと同じグループと項目の並びで作る', () => {
    expect(gameDataOf(withBlankValues).map(sectionStructureOf)).toEqual(gameDataOf().map(sectionStructureOf));
  });
});

describe('基本の項目（神我狩の仕様書「基本の項目」）', () => {
  /**
   * キャラクターのシートのアドレスを変えてゲームデータを作り、プロフィールのグループ「基本」の最後の項目を取り出す。
   *
   * @param sheetUrl キャラクターのシートのアドレス
   * @returns プロフィールのグループ「基本」の最後の項目
   */
  const lastProfileFieldOf = (sheetUrl: string): PieceField | undefined => {
    const character = characterOf();
    const sections = gameDataOfCharacter({ ...character, profile: { ...character.profile, sheetUrl } });
    return groupAt(sections, 'プロフィール', '基本').fields.at(-1);
  };

  it.each<{ expected: PieceField; params: [string] }>([
    { expected: noteField('参照元', SHEET_URL), params: [SHEET_URL] },
  ])(
    '参照元はプロフィールのグループ「基本」の最後の長文の項目で、値はキャラクターのシートのアドレス $params.0（代表的な値）',
    ({ expected, params }) => {
      const actual = lastProfileFieldOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<{ expected: PieceField; params: [string] }>([{ expected: noteField('参照元', ''), params: [''] }])(
    '参照元はプロフィールのグループ「基本」の最後の長文の項目で、キャラクターのシートのアドレスが空の文字なら値は空の文字（境界値）',
    ({ expected, params }) => {
      const actual = lastProfileFieldOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('武器と所持品の名前の番号（神我狩の仕様書「武器と所持品の名前の番号」）', () => {
  /**
   * 武器と盾の表と所持品の表を名前だけの行にしてゲームデータを作り、武器と所持品のセクションのグループの名前を取り出す。
   *
   * @param weaponNames 武器と盾の表の行の名前（表の順）
   * @param itemNames 所持品の表の行の名前（表の順）
   * @returns 武器のセクションと所持品のセクションのグループの名前
   */
  const weaponAndItemGroupNamesOf = (weaponNames: readonly string[], itemNames: readonly string[]) => {
    const sections = gameDataOf(
      withNamedRows(ARMS_TABLE_COLUMNS, weaponNames),
      withNamedRows(ITEM_TABLE_COLUMNS, itemNames)
    );
    return { weapons: groupNamesOf(sections, '武器'), items: groupNamesOf(sections, '所持品') };
  };

  it.each<NameNumberCase>([
    {
      expected: { weapons: ['試しの剣', '試しの剣(2)', '試しの剣(3)'], items: ['試しの薬', '試しの薬(2)'] },
      params: [
        ['試しの剣', '試しの剣', '試しの剣'],
        ['試しの薬', '試しの薬'],
      ],
    },
  ])(
    '武器の名前が $params.0 で所持品の名前が $params.1 なら、グループの名前は同じ名前の 2 つ目から (2) から順に番号を付けた $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = weaponAndItemGroupNamesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<NameNumberCase>([
    // 武器と所持品に同じ名前があっても、武器と所持品は別々の並びとして番号を付ける
    { expected: { weapons: ['試しの剣'], items: ['試しの剣'] }, params: [['試しの剣'], ['試しの剣']] },
    // 間に違う名前の行があっても、同じ名前の 2 つ目に番号を付ける
    {
      expected: { weapons: ['試しの剣', '試しの盾', '試しの剣(2)'], items: [] },
      params: [['試しの剣', '試しの盾', '試しの剣'], []],
    },
  ])(
    '武器の名前が $params.0 で所持品の名前が $params.1 なら、グループの名前は $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = weaponAndItemGroupNamesOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('リソースのセクション（神我狩の仕様書「リソースのセクション」）', () => {
  /**
   * コネクションの表を名前だけの行にしてゲームデータを作り、感情の現在値を取り出す。
   *
   * @param connectionNames コネクションの表の行の名前（表の順）
   * @returns 感情の現在値
   */
  const emotionCurrentOf = (connectionNames: readonly string[]): string => {
    const sections = gameDataOf(withNamedRows(CONNECTION_TABLE_COLUMNS, connectionNames));
    return resourceOf(groupAt(sections, 'リソース', '基本').fields, '感情').value.current;
  };

  it('グループ「基本」だけを持ち、ポップアップ表示にする', () => {
    const { groups } = sectionOf(gameDataOf(), 'リソース');
    expect(groups.map((group) => [group.name, group.settings])).toEqual([['基本', { popup: true }]]);
  });

  it('グループ「基本」の 8 つの項目の名前と種別と設定と初期値と値は、ちょうど仕様書の表のとおり', () => {
    expect(groupAt(gameDataOf(), 'リソース', '基本').fields).toEqual([
      {
        kind: 'resource',
        name: '生命力',
        settings: { min: 0, changeEffect: true },
        initial: { current: '', max: '' },
        value: { current: '30', max: '30' },
      },
      {
        kind: 'resource',
        name: '霊紋',
        settings: { changeEffect: true },
        initial: { current: '22', max: '22' },
        value: { current: '22', max: '22' },
      },
      {
        kind: 'resource',
        name: '感情',
        settings: { min: 0 },
        initial: { current: '', max: '7' },
        value: { current: '1', max: '7' },
      },
      numberField('行動値', '13'),
      numberField('移動力', '6', '', { unit: 'マス', min: 0 }),
      numberField('全力移動', '18', '', { unit: 'マス', min: 0 }),
      numberField('装甲', '4'),
      numberField('結界', '2'),
    ]);
  });

  it.each<{ expected: string; params: [string[]] }>([{ expected: '2', params: [['試しの師匠', '試しの友']] }])(
    'コネクションの表の名前のある行の名前が $params.0 なら、感情の現在値はその行の数の $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = emotionCurrentOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<{ expected: string; params: [string[]] }>([{ expected: '0', params: [[]] }])(
    'コネクションの表に名前のある行がなければ、感情の現在値は $expected（境界値）',
    ({ expected, params }) => {
      const actual = emotionCurrentOf(...params);
      expect(actual).toBe(expected);
    }
  );
});

describe('能力値のセクション（神我狩の仕様書「能力値のセクション」）', () => {
  it('グループ「基本」だけを持ち、能力値ごとに能力基本値と判定値の数値の項目を体力、敏捷、知性、精神、幸運の順に並べ、最後に主能力値の計算の項目を置く', () => {
    const sections = gameDataOfCharacter({ ...characterOf(), abilities: DISTINCT_ABILITIES });
    expect(groupContentsOf(sectionOf(sections, '能力値'))).toEqual([
      {
        name: '基本',
        fields: [
          numberField('体力基本値', '11'),
          numberField('体力', '12'),
          numberField('敏捷基本値', '13'),
          numberField('敏捷', '14'),
          numberField('知性基本値', '15'),
          numberField('知性', '16'),
          numberField('精神基本値', '17'),
          numberField('精神', '18'),
          numberField('幸運基本値', '19'),
          numberField('幸運', '20'),
          {
            kind: 'calc',
            name: '主能力値',
            settings: { formula: 'max(体力基本値,敏捷基本値,知性基本値,精神基本値,幸運基本値)' },
          },
        ],
      },
    ]);
  });
});

describe('戦闘能力値のセクション（神我狩の仕様書「戦闘能力値のセクション」）', () => {
  it('グループ「基本」だけを持ち、10 の数値の項目を仕様書の順に並べ、生命燃焼時の生命力は体力の能力基本値', () => {
    const character: KamigakariCharacter = {
      ...characterOf(),
      abilities: DISTINCT_ABILITIES,
      battle: {
        accuracy: '21',
        evasion: '22',
        activation: '23',
        resistance: '24',
        insight: '25',
        physicalDamage: '26',
        magicalDamage: '27',
      },
      dualAttack: { accuracy: '28', damage: '29' },
    };
    expect(groupContentsOf(sectionOf(gameDataOfCharacter(character), '戦闘能力値'))).toEqual([
      {
        name: '基本',
        fields: [
          numberField('命中', '21'),
          numberField('回避', '22'),
          numberField('発動', '23'),
          numberField('抵抗', '24'),
          numberField('看破', '25'),
          numberField('物D', '26'),
          numberField('魔D', '27'),
          numberField('両手攻撃の命中値', '28'),
          numberField('両手攻撃のダメージ値', '29'),
          numberField('生命燃焼時の生命力', '11'),
        ],
      },
    ]);
  });
});

describe('武器のセクション（神我狩の仕様書「武器のセクション」）', () => {
  /** 仕様書の用法の言葉（仕様書の順） */
  const GRIP_WORDS = ['片手', '両手'];

  /** 仕様書のカテゴリの言葉（仕様書の順） */
  const CATEGORY_WORDS = ['肉弾/剣', '肉弾/槍', '肉弾/斧', '肉弾/槌', '射撃', '射撃/※', '魔法', '盾'];

  /**
   * 名前のある最初の武器の値を変えた 1 行だけを武器の行にしてゲームデータを作り、その武器のグループの項目の値を取り出す。
   *
   * @param fieldName 項目の名前
   * @param weapon 変える武器の値
   * @returns 項目の値
   */
  const weaponValueOf = (fieldName: string, weapon: Partial<KamigakariWeapon>): string => {
    const character = characterOf();
    const rows = kamigakariNamedRowsOf(character);
    const sections = kamigakariGameDataOf(character, { ...rows, weapons: [{ ...rows.weapons[0], ...weapon }] });
    const [group] = sectionOf(sections, '武器').groups;
    return fieldValueOf(group, fieldName);
  };

  /**
   * 装備のチェックの有無を変えて、装備の値を取り出す。
   *
   * @param equipped 装備のチェックがあるか
   * @returns 装備の値
   */
  const equippedOf = (equipped: boolean): string => weaponValueOf('装備', { equipped });

  /**
   * キャラクターの武器の用法の値を変えて、用法の値を取り出す。
   *
   * @param grip キャラクターの武器の用法の値
   * @returns 用法の値
   */
  const gripOf = (grip: string): string => weaponValueOf('用法', { grip });

  /**
   * キャラクターの武器のカテゴリの値を変えて、カテゴリの値を取り出す。
   *
   * @param category キャラクターの武器のカテゴリの値
   * @returns カテゴリの値
   */
  const categoryOf = (category: string): string => weaponValueOf('カテゴリ', { category });

  /**
   * 言葉ごとに、その言葉を当てて項目にその言葉が入る組を作る。
   *
   * @param words 言葉
   * @returns 組（言葉の順）
   */
  const listedWordCasesOf = (words: readonly string[]): WordCase[] =>
    words.map((word): WordCase => ({ expected: word, params: [word] }));

  it('テーブル表示にし、名前のある武器と盾の行ごとに行の名前のグループを作り、9 つのテキストの項目を仕様書の順に並べる', () => {
    const section = sectionOf(gameDataOf(), '武器');
    expect(section.settings).toEqual({ table: true });
    expect(groupContentsOf(section)).toEqual([
      { name: '試しの刀', fields: weaponFieldsOf('○', '片手', '肉弾/剣', '近接', '1体', '', '10', '7', '') },
      {
        name: '試しの短刀',
        fields: weaponFieldsOf('○', '片手', '肉弾/剣', '近接', '1体', '', '9', '6', '投げられる'),
      },
      { name: '試しの杖', fields: weaponFieldsOf('', '両手', '魔法', '6マス', '1体', '消滅', '6', '5', '') },
      { name: '試しの盾', fields: weaponFieldsOf('', '片手', '盾', '', '', '', '', '', '') },
      {
        name: '合成：試しの牙',
        fields: weaponFieldsOf('', '片手', '', '', '', '', '8', '5', 'その[武器]の[物D]を+2する'),
      },
    ]);
  });

  it('当てる言葉は仕様書の用法の 2 つとカテゴリの 8 つ', () => {
    expect([GRIP_WORDS.length, CATEGORY_WORDS.length]).toEqual([2, 8]);
  });

  it.each<{ expected: string; params: [boolean] }>([
    { expected: '○', params: [true] },
    { expected: '', params: [false] },
  ])('装備のチェックが $params.0 の武器の装備は $expected（代表的な値）', ({ expected, params }) => {
    const actual = equippedOf(...params);
    expect(actual).toBe(expected);
  });

  it.each(listedWordCasesOf(GRIP_WORDS))(
    '武器の用法の値が仕様書の言葉 $params.0 なら、用法はその言葉（代表的な値）',
    ({ expected, params }) => {
      const actual = gripOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<WordCase>([
    // 「仕様書の言葉と同じ」を空の文字で破る
    { expected: '片手', params: [''] },
    // 「仕様書の言葉と同じ」を後ろの余分な空白で破る
    { expected: '片手', params: ['両手 '] },
    // 「仕様書の言葉と同じ」を欠けた文字で破る
    { expected: '片手', params: ['両'] },
  ])('武器の用法の値が定義の外の $params.0 なら、用法は初期値の $expected（エラーケース）', ({ expected, params }) => {
    const actual = gripOf(...params);
    expect(actual).toBe(expected);
  });

  it.each(listedWordCasesOf(CATEGORY_WORDS))(
    '武器のカテゴリの値が仕様書の言葉 $params.0 なら、カテゴリはその言葉（代表的な値）',
    ({ expected, params }) => {
      const actual = categoryOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<WordCase>([
    // 「仕様書の言葉と同じ」を空の文字で破る
    { expected: '', params: [''] },
    // 「仕様書の言葉と同じ」を後ろの余分な空白で破る
    { expected: '', params: ['肉弾/剣 '] },
    // 「仕様書の言葉と同じ」を欠けた文字で破る
    { expected: '', params: ['肉弾'] },
  ])(
    '武器のカテゴリの値が定義の外の $params.0 なら、カテゴリは初期値の空の文字（エラーケース）',
    ({ expected, params }) => {
      const actual = categoryOf(...params);
      expect(actual).toBe(expected);
    }
  );
});

describe('特性とタレントのセクション（神我狩の仕様書「特性とタレントのセクション」）', () => {
  /**
   * 特性とタレントの表を名前だけの行にしてゲームデータを作り、グループ「基本」の項目の名前を取り出す。
   *
   * @param talentNames 特性とタレントの表の行の名前（表の順）
   * @returns グループ「基本」の項目の名前
   */
  const talentFieldNamesOf = (talentNames: readonly string[]): string[] =>
    groupAt(gameDataOf(withNamedRows(SKILL_TABLE_COLUMNS, talentNames)), '特性とタレント', '基本').fields.map(
      (field) => field.name
    );

  it('グループ「基本」だけを持ち、名前のある特性とタレントの行ごとに、名前が行の名前で値が特性とタレントの説明の長文の項目を表の順に並べる', () => {
    expect(groupContentsOf(sectionOf(gameDataOf(), '特性とタレント'))).toEqual([
      {
        name: '基本',
        fields: [
          noteField(
            '試しの一撃',
            [
              '≪試しの一撃≫[取得元:メイン]',
              '[タイミング:攻撃][距離:武器][対象:武器]',
              '[コスト:偶][制限:1/T]',
              '[効果]:命中判定の達成値に+2する。',
            ].join('\n')
          ),
          noteField(
            '試しの守り',
            [
              '≪試しの守り≫[取得元:サブ]',
              '[タイミング:常時][距離:使用者][対象:使用者]',
              '[コスト:なし]',
              '[効果]:[装甲]に+1する。',
            ].join('\n')
          ),
        ],
      },
    ]);
  });

  it.each<NamesCase>([{ expected: ['試しの技', '試しの構え'], params: [['試しの技', '試しの構え']] }])(
    '特性とタレントの行の名前が $params.0 なら、項目の名前は行の名前の $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = talentFieldNamesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<NamesCase>([{ expected: ['試しの技', '試しの技'], params: [['試しの技', '試しの技']] }])(
    '特性とタレントの行の名前が $params.0 なら、同じ名前にも番号を付けずに項目の名前は行の名前の $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = talentFieldNamesOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('所持品のセクション（神我狩の仕様書「所持品のセクション」）', () => {
  it('名前のある所持品の行ごとに行の名前のグループを作り、個数の数値の項目と備考のテキストの項目を並べる', () => {
    expect(groupContentsOf(sectionOf(gameDataOf(), '所持品'))).toEqual([
      {
        name: 'アムリタ',
        fields: [numberField('個数', '2', '', { min: 0 }), textField('備考', '生命力を回復する。')],
      },
    ]);
  });
});

describe('コネクションのセクション（神我狩の仕様書「コネクションのセクション」）', () => {
  /**
   * コネクションの表を名前だけの行にしてゲームデータを作り、コネクションのセクションのグループの名前を取り出す。
   *
   * @param connectionNames コネクションの表の行の名前（表の順）
   * @returns グループの名前
   */
  const connectionGroupNamesOf = (connectionNames: readonly string[]): string[] =>
    groupNamesOf(gameDataOf(withNamedRows(CONNECTION_TABLE_COLUMNS, connectionNames)), 'コネクション');

  it('テーブル表示にし、名前のあるコネクションの行ごとに行の名前のグループを作り、関係のテキストの項目を置く', () => {
    const section = sectionOf(gameDataOf(), 'コネクション');
    expect(section.settings).toEqual({ table: true });
    expect(groupContentsOf(section)).toEqual([{ name: '試しの師匠', fields: [textField('関係', '師弟')] }]);
  });

  it.each<NamesCase>([{ expected: ['試しの師匠', '試しの友'], params: [['試しの師匠', '試しの友']] }])(
    'コネクションの行の名前が $params.0 なら、グループの名前は行の名前の $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = connectionGroupNamesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<NamesCase>([{ expected: ['試しの友', '試しの友'], params: [['試しの友', '試しの友']] }])(
    'コネクションの行の名前が $params.0 なら、同じ名前にも番号を付けずにグループの名前は行の名前の $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = connectionGroupNamesOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('プロフィールのセクション（神我狩の仕様書「プロフィールのセクション」）', () => {
  /** 種族の名前と仕様書の種族の型の言葉を当てる組（仕様書の言葉の順） */
  const SPECIES_TYPE_CASES: NameAndWordCase[] = [
    { expected: '試しの種族 戦士型', params: ['試しの種族', '戦士'] },
    { expected: '試しの種族 汎用型', params: ['試しの種族', '汎用'] },
    { expected: '試しの種族 魔法型', params: ['試しの種族', '魔法'] },
  ];

  /** 称号の名前と仕様書の称号のタイプの言葉を当てる組（仕様書の言葉の順） */
  const TITLE_TYPE_CASES: NameAndWordCase[] = [
    { expected: '試しの称号 タイプA', params: ['試しの称号', 'A'] },
    { expected: '試しの称号 タイプB', params: ['試しの称号', 'B'] },
  ];

  /**
   * キャラクターのプロフィールの値を変えてゲームデータを作り、プロフィールのグループ「基本」の項目の値を取り出す。
   *
   * @param fieldName 項目の名前
   * @param profile 変えるプロフィールの値
   * @returns 項目の値
   */
  const profileValueOf = (fieldName: string, profile: Partial<KamigakariProfile>): string => {
    const character = characterOf();
    const sections = gameDataOfCharacter({ ...character, profile: { ...character.profile, ...profile } });
    return fieldValueOf(groupAt(sections, 'プロフィール', '基本'), fieldName);
  };

  /**
   * 種族の名前と種族の型の値を変えて、種族の値を取り出す。
   *
   * @param species 種族の名前
   * @param speciesType キャラクターの種族の型の値
   * @returns 種族の値
   */
  const speciesOf = (species: string, speciesType: string): string => profileValueOf('種族', { species, speciesType });

  /**
   * メイン称号とサブ称号に同じ名前とタイプの値を入れて、メイン称号とサブ称号の値を取り出す。
   *
   * @param title 称号の名前
   * @param titleType キャラクターの称号のタイプの値
   * @returns メイン称号とサブ称号の値
   */
  const titlesOf = (title: string, titleType: string): string[] =>
    ['メイン称号', 'サブ称号'].map((fieldName) =>
      profileValueOf(fieldName, {
        mainTitle: title,
        mainTitleType: titleType,
        subTitle: title,
        subTitleType: titleType,
      })
    );

  /**
   * 称号の値を 1 つ見る組を、メイン称号とサブ称号の両方にその値が入る組にする。
   *
   * @param cases 称号の名前とタイプを当てる組
   * @returns メイン称号とサブ称号の値を見る組
   */
  const titleCasesOf = (cases: readonly NameAndWordCase[]) =>
    cases.map(({ expected, params }) => ({ expected: [expected, expected], params }));

  it('グループ「基本」だけを持ち、仕様書の表の 14 の項目と参照元の 15 の項目を仕様書の順と種別と設定で並べる', () => {
    expect(groupContentsOf(sectionOf(gameDataOf(), 'プロフィール'))).toEqual([
      {
        name: '基本',
        fields: [
          numberField('レベル', '3', '', { min: 1 }),
          textField('種族', '人間 戦士型'),
          textField('メイン称号', 'アークスレイヤー タイプA'),
          textField('サブ称号', 'ダークハンター タイプB'),
          textField('表の職業', '一般学生'),
          textField('組織', '退魔師協会'),
          textField('性別', ''),
          textField('年齢', '17'),
          textField('経緯', '生来から得た'),
          textField('霊紋の位置', '右手の甲'),
          textField('霊紋の形', '太陽'),
          textField('目的', '世界を救うため'),
          numberField('所持金', '200', '', { unit: 'G' }),
          noteField('その他メモ', '試しのメモ\r\n2 行目'),
          noteField('参照元', SHEET_URL),
        ],
      },
    ]);
  });

  it('当てる言葉は仕様書の種族の型の 3 つと称号のタイプの 2 つ', () => {
    expect([SPECIES_TYPE_CASES.length, TITLE_TYPE_CASES.length]).toEqual([3, 2]);
  });

  it.each(SPECIES_TYPE_CASES)(
    '種族の名前が $params.0 で種族の型の値が仕様書の言葉 $params.1 なら、種族は名前と言葉の後ろに「型」を付けた値を半角の空白でつないだ $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = speciesOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<NameAndWordCase>([{ expected: '魔法型', params: ['', '魔法'] }])(
    '種族の名前が空の文字で種族の型の値が $params.1 なら、種族は区切りの空白を置かずに $expected（境界値）',
    ({ expected, params }) => {
      const actual = speciesOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<NameAndWordCase>([
    // 「仕様書の言葉と同じ」を空の文字で破る
    { expected: '試しの種族', params: ['試しの種族', ''] },
    // 「仕様書の言葉と同じ」を後ろの余分な文字で破る
    { expected: '試しの種族', params: ['試しの種族', '戦士型'] },
    // 「仕様書の言葉と同じ」を欠けた文字で破る
    { expected: '試しの種族', params: ['試しの種族', '戦'] },
  ])(
    '種族の名前が $params.0 で種族の型の値が定義の外の $params.1 なら、種族は名前だけの $expected（エラーケース）',
    ({ expected, params }) => {
      const actual = speciesOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each(titleCasesOf(TITLE_TYPE_CASES))(
    '称号の名前が $params.0 でタイプの値が仕様書の言葉 $params.1 なら、メイン称号とサブ称号は名前と言葉の前に「タイプ」を付けた値を半角の空白でつないだ $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = titlesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each(titleCasesOf([{ expected: 'タイプB', params: ['', 'B'] }]))(
    '称号の名前が空の文字でタイプの値が $params.1 なら、メイン称号とサブ称号は区切りの空白を置かずに $expected（境界値）',
    ({ expected, params }) => {
      const actual = titlesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each(
    titleCasesOf([
      // 「仕様書の言葉と同じ」を空の文字で破る
      { expected: '試しの称号', params: ['試しの称号', ''] },
      // 「仕様書の言葉と同じ」を前の余分な文字で破る
      { expected: '試しの称号', params: ['試しの称号', 'タイプA'] },
      // 「仕様書の言葉と同じ」を文字種（小文字）で破る
      { expected: '試しの称号', params: ['試しの称号', 'a'] },
    ])
  )(
    '称号の名前が $params.0 でタイプの値が定義の外の $params.1 なら、メイン称号とサブ称号は名前だけの $expected（エラーケース）',
    ({ expected, params }) => {
      const actual = titlesOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});
