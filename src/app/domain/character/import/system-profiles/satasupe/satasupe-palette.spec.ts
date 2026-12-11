// サタスペのパレットの作り方の単体テスト。
// ゲームデータから、判定とリソース操作と攻撃と表と変数のパレットの見出しを仕様書の順に作る処理を確かめる。
// 攻撃の見出しは、キャラクターを通さずに作ったゲームデータで確かめ、行がゲームデータの値で決まることを見る。
import { type PaletteBlock, paletteTextOf } from '@axe/domain/character/import/imported-palette-blocks';
import type { PieceGroup, PieceSection } from '@axe/domain/character/import/sheet-import-piece-contents';
import { satasupePaletteHeadingsOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-palette';
import { satasupeGameDataOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-sheet-layout';
import { paletteVariableSite } from '@axe/domain/chat/chat-palette';
import { satasupeCharacterOf, satasupeSheet } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { SheetChange, withValueAt } from '@axe/testing/sheet-import/sheet-changes';

/** 武器のグループの項目の値。書かない値は空の文字 */
interface WeaponValues {
  /** 命中 */
  readonly accuracy?: string;
  readonly damage?: string;
  readonly range?: string;
  /** 必殺 */
  readonly critical?: string;
  /** 特殊機能 */
  readonly notes?: string;
}

/**
 * ゲームデータの武器のグループを、キャラクターを通さずに型どおりに作る。
 * 項目は命中とダメージと射程と必殺と特殊機能で、仕様書の順と種別。
 *
 * @param name グループの名前
 * @param values 項目の値
 * @returns 武器のグループ
 */
const weaponGroup = (name: string, values: WeaponValues = {}): PieceGroup => ({
  name,
  fields: [
    { kind: 'text', name: '命中', settings: {}, initial: '', value: values.accuracy ?? '' },
    { kind: 'text', name: 'ダメージ', settings: {}, initial: '', value: values.damage ?? '' },
    { kind: 'text', name: '射程', settings: {}, initial: '', value: values.range ?? '' },
    { kind: 'number', name: '必殺', settings: {}, initial: '', value: values.critical ?? '' },
    { kind: 'text', name: '特殊機能', settings: {}, initial: '', value: values.notes ?? '' },
  ],
});

/**
 * 武器のグループを武器のセクションに置いたゲームデータを作る。
 *
 * @param groups 武器のグループ
 * @returns ゲームデータ
 */
const weaponDataOf = (groups: readonly PieceGroup[]): PieceSection[] => [
  { name: '武器', settings: { table: true }, groups },
];

/**
 * パレットの見出しから名前の見出しを取り出す。
 *
 * @param headings パレットの見出し
 * @param heading 見出しの名前
 * @returns 見出し
 * @throws {Error} 見出しがないとき
 */
const blockOf = (headings: readonly PaletteBlock[], heading: string): PaletteBlock => {
  const found = headings.find((block) => block.heading === heading);
  if (!found) throw new Error(`見出しがない: ${heading}`);
  return found;
};

/**
 * ゲームデータからパレットの見出しを作り、攻撃の見出しの行を取り出す。
 *
 * @param gameData ゲームデータ
 * @returns 攻撃の見出しの行
 */
const attackLinesOf = (gameData: readonly PieceSection[]): readonly string[] =>
  blockOf(satasupePaletteHeadingsOf(gameData), '攻撃').lines;

/**
 * 架空のシートに変える道具をかけ、キャラクターとゲームデータを通してパレットの見出しを作り、攻撃の見出しの行を取り出す。
 *
 * @param changes 変える道具
 * @returns 攻撃の見出しの行
 */
const sheetAttackLinesOf = (...changes: SheetChange[]): readonly string[] =>
  attackLinesOf(satasupeGameDataOf(satasupeCharacterOf(satasupeSheet(...changes))));

/**
 * 名前が a の武器 1 つのゲームデータからパレットの見出しを作り、攻撃の見出しの行を取り出す。
 *
 * @param values 武器の項目の値
 * @returns 攻撃の見出しの行
 */
const singleWeaponLinesOf = (values: WeaponValues): readonly string[] =>
  attackLinesOf(weaponDataOf([weaponGroup('a', values)]));

/** 手で攻撃を書くための雛形の行 */
const ATTACK_TEMPLATE = ['({攻撃力}{重傷}+0)R>=5[,{ファンブル率},13] 命中判定', 'C(+0) ダメージ'];

/** 架空の武器 3 つのグループ */
const WEAPON_GROUPS = [
  weaponGroup('架空の拳銃', { accuracy: '7', damage: '+5', range: '射撃', critical: '12', notes: '暗器、必殺12' }),
  weaponGroup('架空のバット', { accuracy: '8', damage: '+{破壊力}+1', range: '格闘' }),
  weaponGroup('架空の猟銃', { accuracy: '9', damage: '+6', range: '射撃', notes: '両手 超遠' }),
];

/**
 * 架空の武器 3 つのゲームデータからパレットの見出しを作る。
 *
 * @returns パレットの見出し（作った順）
 */
const weaponPaletteHeadings = (): PaletteBlock[] => satasupePaletteHeadingsOf(weaponDataOf(WEAPON_GROUPS));

/** 架空の武器 3 つのときのパレットの全文 */
const EXPECTED_PALETTE = `//--- 判定
({犯罪}{重傷}+0)R>=5[,{ファンブル率},13] 犯罪判定
({生活}{重傷}+0)R>=5[,{ファンブル率},13] 生活判定
({恋愛}{重傷}+0)R>=5[,{ファンブル率},13] 恋愛判定
({教養}{重傷}+0)R>=5[,{ファンブル率},13] 教養判定
({戦闘}{重傷}+0)R>=5[,{ファンブル率},13] 戦闘判定
({肉体}{重傷}+0)R>=5[,{ファンブル率},13] 肉体判定
({精神}{重傷}+0)R>=5[,{ファンブル率},13] 精神判定
(0{重傷}+0)R>=5[,{ファンブル率},13] 判定
SR{性業値} 性業値判定

//--- リソース操作
:肉体点-LZ 肉体点を減らす
:精神点-LZ 精神点を減らす
:サイフ-1LZ 買い物（値段{サイフ}以下）
:精神点+({快適度}-0)LZ:肉体点+(1-{肉体重傷})LZ 睡眠（2ターン）
:精神点+1LZ 食事
:精神点-1D6LZ ファンブルからの逆転
({肉体}{重傷}+0)R>=7[1,{ファンブル率},13] 肉体判定（お酒のバッドトリップ）
NPCT :精神点+1LZ お酒（好みの変化も行う）

//--- 攻撃
({攻撃力}{重傷}+0)R>={武器/架空の拳銃/命中}[,{ファンブル率},{武器/架空の拳銃/必殺}] ≪架空の拳銃≫命中判定（射撃・暗器、必殺12）
({攻撃力}{重傷}+0)R>={武器/架空の拳銃/命中}[,{ファンブル率},{武器/架空の拳銃/必殺}S] ≪架空の拳銃≫命中判定（射撃・暗器、必殺12）必殺で止める
C({武器/架空の拳銃/ダメージ}) ≪架空の拳銃≫ダメージ
({攻撃力}{重傷}+0)R>={武器/架空のバット/命中}[,{ファンブル率},13] ≪架空のバット≫命中判定（格闘）
C({武器/架空のバット/ダメージ}) ≪架空のバット≫ダメージ
({攻撃力}{重傷}+0)R>={武器/架空の猟銃/命中}[,{ファンブル率},13] ≪架空の猟銃≫命中判定（射撃・両手 超遠）
C({武器/架空の猟銃/ダメージ}) ≪架空の猟銃≫ダメージ
({攻撃力}{重傷}+0)R>=5[,{ファンブル率},13] 命中判定
C(+0) ダメージ

//--- 計画フェイズ：情報判定
TAGT タグ決定表

//--- 計画フェイズ：イベント表
CrimeIET 犯罪表
LifeIET 生活表
LoveIET 恋愛表
CultureIET 教養表
CombatIET 戦闘表

//--- 計画フェイズ：ハプニング表
CrimeIHT 犯罪表
LifeIHT 生活表
LoveIHT 恋愛表
CultureIHT 教養表
CombatIHT 戦闘表

//--- 計画フェイズ：ロマンス
RomanceFT ロマンスファンブル表

//--- 実行フェイズ：血戦
FumbleT 命中判定ファンブル表
FatalT 致命傷表

//--- 実行フェイズ：ケチャップ
AccidentT アクシデント表
GeneralAT 汎用アクシデント表

//--- 宝物表
GetgT ガラクタ
GetzT 実用品
GetnT 値打ち物
GetkT 奇天烈

//--- アフタープレイ
AfterT その後表

//--- その他
KusaiMT 臭い飯表
EnterT 登場表
BudTT バッドトリップ表
GETSST 「サタスペ」のベースとアクセサリ
NPCT NPCの年齢と好み

//--- 変数
//重傷=-{肉体重傷}-{精神重傷}`;

describe('チャットパレット（サタスペの仕様書「チャットパレット」）', () => {
  it('並べる前の見出しは、ちょうど仕様書の 13 の見出しを仕様書の順に並べ、見出しの中の見出しを持たない', () => {
    const headings = weaponPaletteHeadings();
    expect(headings.map((block) => block.heading)).toEqual([
      '判定',
      'リソース操作',
      '攻撃',
      '計画フェイズ：情報判定',
      '計画フェイズ：イベント表',
      '計画フェイズ：ハプニング表',
      '計画フェイズ：ロマンス',
      '実行フェイズ：血戦',
      '実行フェイズ：ケチャップ',
      '宝物表',
      'アフタープレイ',
      'その他',
      '変数',
    ]);
    expect(headings.flatMap((block) => block.groups ?? [])).toEqual([]);
  });

  it('架空の武器 3 つのゲームデータのパレットの文は、仕様書の行のとおり', () => {
    expect(paletteTextOf(weaponPaletteHeadings())).toBe(EXPECTED_PALETTE);
  });

  it('見出しの行は、アックスのパレットが変数の行として読まない', () => {
    const headingLines = paletteTextOf(weaponPaletteHeadings())
      .split('\n')
      .filter((line) => line.startsWith('//---'));
    expect(headingLines).toHaveLength(13);
    expect(headingLines.map(paletteVariableSite).every((site) => site === null)).toBe(true);
  });
});

describe('判定の見出し（サタスペの仕様書「判定の見出し」）', () => {
  it('9 行はちょうど仕様書のとおり', () => {
    expect(blockOf(weaponPaletteHeadings(), '判定').lines).toEqual([
      '({犯罪}{重傷}+0)R>=5[,{ファンブル率},13] 犯罪判定',
      '({生活}{重傷}+0)R>=5[,{ファンブル率},13] 生活判定',
      '({恋愛}{重傷}+0)R>=5[,{ファンブル率},13] 恋愛判定',
      '({教養}{重傷}+0)R>=5[,{ファンブル率},13] 教養判定',
      '({戦闘}{重傷}+0)R>=5[,{ファンブル率},13] 戦闘判定',
      '({肉体}{重傷}+0)R>=5[,{ファンブル率},13] 肉体判定',
      '({精神}{重傷}+0)R>=5[,{ファンブル率},13] 精神判定',
      '(0{重傷}+0)R>=5[,{ファンブル率},13] 判定',
      'SR{性業値} 性業値判定',
    ]);
  });
});

describe('リソース操作の見出し（サタスペの仕様書「リソース操作の見出し」）', () => {
  it('8 行はちょうど仕様書のとおり', () => {
    expect(blockOf(weaponPaletteHeadings(), 'リソース操作').lines).toEqual([
      ':肉体点-LZ 肉体点を減らす',
      ':精神点-LZ 精神点を減らす',
      ':サイフ-1LZ 買い物（値段{サイフ}以下）',
      ':精神点+({快適度}-0)LZ:肉体点+(1-{肉体重傷})LZ 睡眠（2ターン）',
      ':精神点+1LZ 食事',
      ':精神点-1D6LZ ファンブルからの逆転',
      '({肉体}{重傷}+0)R>=7[1,{ファンブル率},13] 肉体判定（お酒のバッドトリップ）',
      'NPCT :精神点+1LZ お酒（好みの変化も行う）',
    ]);
  });

  it('パレットのリソースの操作には、すべて LZ を付ける', () => {
    const operations = paletteTextOf(weaponPaletteHeadings()).match(/:[^:\s]+/g) ?? [];
    expect(operations.length).toBeGreaterThan(0);
    expect(operations.filter((operation) => !operation.endsWith('LZ'))).toEqual([]);
  });
});

describe('攻撃の見出し（サタスペの仕様書「攻撃の見出し」「名称の改行と番号」「武器のセクション」）', () => {
  it('仕様書の例の 2 つの武器を持つコマの行は、ちょうど仕様書の例の 7 行', () => {
    expect(
      sheetAttackLinesOf(
        withValueAt('weapons', [
          { name: '試しの刀', aim: '7', damage: '破壊力+1', range: '格闘', notes: null },
          { name: '試しの銃', aim: '8', damage: '5', range: '射撃', notes: '必殺12' },
        ])
      )
    ).toEqual([
      '({攻撃力}{重傷}+0)R>={武器/試しの刀/命中}[,{ファンブル率},13] ≪試しの刀≫命中判定（格闘）',
      'C({武器/試しの刀/ダメージ}) ≪試しの刀≫ダメージ',
      '({攻撃力}{重傷}+0)R>={武器/試しの銃/命中}[,{ファンブル率},{武器/試しの銃/必殺}] ≪試しの銃≫命中判定（射撃・必殺12）',
      '({攻撃力}{重傷}+0)R>={武器/試しの銃/命中}[,{ファンブル率},{武器/試しの銃/必殺}S] ≪試しの銃≫命中判定（射撃・必殺12）必殺で止める',
      'C({武器/試しの銃/ダメージ}) ≪試しの銃≫ダメージ',
      '({攻撃力}{重傷}+0)R>=5[,{ファンブル率},13] 命中判定',
      'C(+0) ダメージ',
    ]);
  });

  it('武器のセクションにグループがなければ、雛形の 2 行だけを置く', () => {
    expect(attackLinesOf(weaponDataOf([]))).toEqual(ATTACK_TEMPLATE);
  });

  it.each<{ expected: string; params: [PieceSection[]] }>([
    // 「武器のセクションを持つ」を破る
    { expected: 'ゲームデータにセクション「武器」がない', params: [[]] },
  ])(
    '定義の外のゲームデータ $params からパレットの見出しを作ると例外「$expected」を投げる（エラーケース）',
    ({ expected, params }) => {
      const act = () => satasupePaletteHeadingsOf(...params);
      expect(act).toThrow(expected);
    }
  );

  it('武器のセクションのグループの順に、グループごとに命中判定の行とダメージの行を並べ、最後に雛形の行を置く', () => {
    const names = blockOf(weaponPaletteHeadings(), '攻撃').lines.map((line) => /≪(.+?)≫/.exec(line)?.[1] ?? line);
    expect(names).toEqual([
      '架空の拳銃',
      '架空の拳銃',
      '架空の拳銃',
      '架空のバット',
      '架空のバット',
      '架空の猟銃',
      '架空の猟銃',
      ...ATTACK_TEMPLATE,
    ]);
  });

  it('武器のセクションのグループだけから行を作り、ほかのセクションのグループは読まない', () => {
    const gameData: PieceSection[] = [
      { name: '乗物', groups: [weaponGroup('試しの車', { accuracy: '7' })] },
      ...weaponDataOf([weaponGroup('a', { accuracy: '7' })]),
    ];
    expect(attackLinesOf(gameData)).toEqual([
      '({攻撃力}{重傷}+0)R>={武器/a/命中}[,{ファンブル率},13] ≪a≫命中判定',
      ...ATTACK_TEMPLATE,
    ]);
  });

  it.each<{ name: string; expected: string[]; params: [WeaponValues] }>([
    {
      name: '行はゲームデータの項目の値で決まり、特殊機能に必殺があっても、必殺の項目が空の文字なら、命中判定の行は 1 行',
      expected: ['({攻撃力}{重傷}+0)R>={武器/a/命中}[,{ファンブル率},13] ≪a≫命中判定（必殺12）', ...ATTACK_TEMPLATE],
      params: [{ accuracy: '7', notes: '必殺12' }],
    },
    {
      name: '行はゲームデータの項目の値で決まり、特殊機能に必殺がなくても、必殺の項目があれば、命中判定の行は 2 行',
      expected: [
        '({攻撃力}{重傷}+0)R>={武器/a/命中}[,{ファンブル率},{武器/a/必殺}] ≪a≫命中判定',
        '({攻撃力}{重傷}+0)R>={武器/a/命中}[,{ファンブル率},{武器/a/必殺}S] ≪a≫命中判定必殺で止める',
        ...ATTACK_TEMPLATE,
      ],
      params: [{ accuracy: '7', critical: '12' }],
    },
  ])('$name（間違えやすいケース）', ({ expected, params }) => {
    const actual = singleWeaponLinesOf(...params);
    expect(actual).toEqual(expected);
  });

  it('武器の名称の改行は空白にし、同じ名前の 2 つ目からは番号を付けた名前を行に使う', () => {
    expect(
      sheetAttackLinesOf(
        withValueAt('weapons', [
          { name: '試しの\n銃', aim: '7' },
          { name: '試しの 銃', damage: '5' },
        ])
      )
    ).toEqual([
      '({攻撃力}{重傷}+0)R>={武器/試しの 銃/命中}[,{ファンブル率},13] ≪試しの 銃≫命中判定',
      'C({武器/試しの 銃(2)/ダメージ}) ≪試しの 銃(2)≫ダメージ',
      ...ATTACK_TEMPLATE,
    ]);
  });

  it('名称と命中とダメージと射程と特殊機能が同じ武器は、保管が違っても 1 組の行にする', () => {
    const values = { name: '試しの銃', aim: '7', damage: '+5', range: '射撃' };
    expect(sheetAttackLinesOf(withValueAt('weapons', [values, { ...values, place: 'アジト' }]))).toEqual([
      '({攻撃力}{重傷}+0)R>={武器/試しの銃/命中}[,{ファンブル率},13] ≪試しの銃≫命中判定（射撃）',
      'C({武器/試しの銃/ダメージ}) ≪試しの銃≫ダメージ',
      ...ATTACK_TEMPLATE,
    ]);
  });

  it('名称が空の武器の行からは行を作らない', () => {
    const lines = sheetAttackLinesOf(withValueAt('weapons', [{ name: null, aim: '7', damage: '5' }]));
    expect(lines).toEqual(ATTACK_TEMPLATE);
  });
});

describe('命中判定の行（サタスペの仕様書「命中判定の行」）', () => {
  /**
   * 名前が a で命中が 7 の武器 1 つのゲームデータから、射程と特殊機能を変えて攻撃の見出しの行を作る。
   *
   * @param range 射程
   * @param notes 特殊機能
   * @returns 攻撃の見出しの行
   */
  const rangeAndNotesLinesOf = (range: string, notes: string): readonly string[] =>
    singleWeaponLinesOf({ accuracy: '7', range, notes });

  /**
   * 命中が 7 の武器 1 つのゲームデータから、グループの名前を変えて攻撃の見出しの行を作る。
   *
   * @param name 武器のグループの名前
   * @returns 攻撃の見出しの行
   */
  const namedWeaponLinesOf = (name: string): readonly string[] =>
    attackLinesOf(weaponDataOf([weaponGroup(name, { accuracy: '7' })]));

  /**
   * 名前が a で必殺が空の文字の武器 1 つの攻撃の見出しの行を、命中判定の行の後ろに付く文から作る。
   *
   * @param suffix 命中判定の行の後ろに付く射程と特殊機能の文
   * @returns 命中判定の行と雛形の行
   */
  const hitLinesWith = (suffix: string): string[] => [
    `({攻撃力}{重傷}+0)R>={武器/a/命中}[,{ファンブル率},13] ≪a≫命中判定${suffix}`,
    ...ATTACK_TEMPLATE,
  ];

  /**
   * 必殺が空の文字の武器 1 つの攻撃の見出しの行を、命中の参照と印で囲んだ武器の名前から作る。
   *
   * @param reference 命中の参照
   * @param marked 印で囲んだ武器の名前
   * @returns 命中判定の行と雛形の行
   */
  const namedHitLinesOf = (reference: string, marked: string): string[] => [
    `({攻撃力}{重傷}+0)R>=${reference}[,{ファンブル率},13] ${marked}命中判定`,
    ...ATTACK_TEMPLATE,
  ];

  it.each<{ name: string; expected: string[]; params: [WeaponValues] }>([
    {
      name: '必殺が空の文字なら、必殺を 13 で振る 1 行',
      expected: ['({攻撃力}{重傷}+0)R>={武器/a/命中}[,{ファンブル率},13] ≪a≫命中判定', ...ATTACK_TEMPLATE],
      params: [{ accuracy: '7' }],
    },
    {
      name: '必殺が空でなければ、必殺の項目で振る行と必殺で止める行の 2 行',
      expected: [
        '({攻撃力}{重傷}+0)R>={武器/a/命中}[,{ファンブル率},{武器/a/必殺}] ≪a≫命中判定',
        '({攻撃力}{重傷}+0)R>={武器/a/命中}[,{ファンブル率},{武器/a/必殺}S] ≪a≫命中判定必殺で止める',
        ...ATTACK_TEMPLATE,
      ],
      params: [{ accuracy: '7', critical: '12' }],
    },
  ])('$name（代表的な値）', ({ expected, params }) => {
    const actual = singleWeaponLinesOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<{ name: string; expected: string[]; params: [WeaponValues] }>([
    {
      name: '命中が空白だけでも空でない値なので、命中判定の行を作る',
      expected: ['({攻撃力}{重傷}+0)R>={武器/a/命中}[,{ファンブル率},13] ≪a≫命中判定', ...ATTACK_TEMPLATE],
      params: [{ accuracy: ' ' }],
    },
  ])('$name（間違えやすいケース）', ({ expected, params }) => {
    const actual = singleWeaponLinesOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<{ expected: string[]; params: [WeaponValues] }>([
    // 「命中が空でない」を破る。必殺があっても命中判定の行を作らない
    {
      expected: ['C({武器/a/ダメージ}) ≪a≫ダメージ', ...ATTACK_TEMPLATE],
      params: [{ critical: '12', damage: '+1' }],
    },
    // 「命中が空でない」を破る。ダメージも空の文字なので、どの行も作らない
    {
      expected: ATTACK_TEMPLATE,
      params: [{ range: '格闘', critical: '12', notes: '必殺12' }],
    },
  ])('定義の外の武器の項目の値 $params には命中判定の行を作らない（エラーケース）', ({ expected, params }) => {
    const actual = singleWeaponLinesOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<{ expected: string[]; params: [string, string] }>([
    { expected: hitLinesWith('（射撃）'), params: ['射撃', ''] },
    { expected: hitLinesWith('（必殺12）'), params: ['', '必殺12'] },
    { expected: hitLinesWith('（射撃・必殺12）'), params: ['射撃', '必殺12'] },
  ])(
    '射程と特殊機能が $params なら、命中判定の行の後ろは空でない値を「・」でつないで（）で囲んだ文（代表的な値）',
    ({ expected, params }) => {
      const actual = rangeAndNotesLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<{ expected: string[]; params: [string, string] }>([{ expected: hitLinesWith(''), params: ['', ''] }])(
    '射程と特殊機能が $params なら、命中判定の行の後ろには（）も書かない（境界値）',
    ({ expected, params }) => {
      const actual = rangeAndNotesLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<{ expected: string[]; params: [string, string] }>([
    { expected: hitLinesWith('（射 撃・a b）'), params: ['射\n撃', 'a\r\nb'] },
    { expected: hitLinesWith('（射 撃）'), params: ['射\r撃', ''] },
    { expected: hitLinesWith('（射撃・爆発3, マヒ2 両手）'), params: ['射撃', '爆発3, マヒ2\n両手'] },
  ])(
    '射程と特殊機能が $params なら、命中判定の行の後ろは改行を半角の空白にした文（特殊ケース）',
    ({ expected, params }) => {
      const actual = rangeAndNotesLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<{ expected: string[]; params: [string, string] }>([
    { expected: hitLinesWith('（ 射撃 ・　）'), params: [' 射撃 ', '　'] },
  ])(
    '射程と特殊機能が $params なら、命中判定の行の後ろは空白を書かれたまま残した文（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = rangeAndNotesLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<{ expected: string[]; params: [string] }>([
    { expected: namedHitLinesOf('{武器/a\\/b/命中}', '≪a/b≫'), params: ['a/b'] },
    { expected: namedHitLinesOf('{武器/a\\\\b/命中}', '≪a\\b≫'), params: ['a\\b'] },
  ])(
    'グループの名前が $params なら、命中の参照の中では \\ と / の前に \\ を付け、印の中は書かれたまま（特殊ケース）',
    ({ expected, params }) => {
      const actual = namedWeaponLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<{ expected: string[]; params: [string] }>([
    { expected: namedHitLinesOf('{武器/《銃》/命中}', '≪《銃》≫'), params: ['《銃》'] },
    { expected: namedHitLinesOf('{武器/ a /命中}', '≪a≫'), params: [' a '] },
  ])(
    'グループの名前が $params なら、命中の参照の中は書かれたままで、印の中はアックスの取り込みが行に書く名前の形（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = namedWeaponLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('ダメージの行（サタスペの仕様書「ダメージの行」）', () => {
  it.each<{ expected: string[]; params: [WeaponValues] }>([
    { expected: ['C({武器/a/ダメージ}) ≪a≫ダメージ', ...ATTACK_TEMPLATE], params: [{ damage: '+1' }] },
  ])('武器の項目の値が $params なら、ダメージの行を作る（代表的な値）', ({ expected, params }) => {
    const actual = singleWeaponLinesOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<{ expected: string[]; params: [WeaponValues] }>([
    { expected: ['C({武器/a/ダメージ}) ≪a≫ダメージ', ...ATTACK_TEMPLATE], params: [{ damage: ' ' }] },
  ])(
    '武器の項目の値が $params なら、空白だけの値も空でない値なので、ダメージの行を作る（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = singleWeaponLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<{ expected: string[]; params: [WeaponValues] }>([
    // 「ダメージが空でない」を破る
    { expected: ATTACK_TEMPLATE, params: [{ damage: '' }] },
  ])('定義の外の武器の項目の値 $params にはダメージの行を作らない（エラーケース）', ({ expected, params }) => {
    const actual = singleWeaponLinesOf(...params);
    expect(actual).toEqual(expected);
  });

  it('グループの名前の / は、参照では \\/ と書き、印の中は書かれたまま', () => {
    expect(attackLinesOf(weaponDataOf([weaponGroup('a/b', { damage: '+1' })]))).toEqual([
      'C({武器/a\\/b/ダメージ}) ≪a/b≫ダメージ',
      ...ATTACK_TEMPLATE,
    ]);
  });
});

describe('表の見出し（サタスペの仕様書「表の見出し」）', () => {
  /** 仕様書の表の見出しと、その下の行（仕様書の順） */
  const TABLE_HEADINGS: Record<string, string[]> = {
    '計画フェイズ：情報判定': ['TAGT タグ決定表'],
    '計画フェイズ：イベント表': [
      'CrimeIET 犯罪表',
      'LifeIET 生活表',
      'LoveIET 恋愛表',
      'CultureIET 教養表',
      'CombatIET 戦闘表',
    ],
    '計画フェイズ：ハプニング表': [
      'CrimeIHT 犯罪表',
      'LifeIHT 生活表',
      'LoveIHT 恋愛表',
      'CultureIHT 教養表',
      'CombatIHT 戦闘表',
    ],
    '計画フェイズ：ロマンス': ['RomanceFT ロマンスファンブル表'],
    '実行フェイズ：血戦': ['FumbleT 命中判定ファンブル表', 'FatalT 致命傷表'],
    '実行フェイズ：ケチャップ': ['AccidentT アクシデント表', 'GeneralAT 汎用アクシデント表'],
    宝物表: ['GetgT ガラクタ', 'GetzT 実用品', 'GetnT 値打ち物', 'GetkT 奇天烈'],
    アフタープレイ: ['AfterT その後表'],
    その他: [
      'KusaiMT 臭い飯表',
      'EnterT 登場表',
      'BudTT バッドトリップ表',
      'GETSST 「サタスペ」のベースとアクセサリ',
      'NPCT NPCの年齢と好み',
    ],
  };

  it('当てる見出しは 9 つで、行は 26', () => {
    expect(Object.keys(TABLE_HEADINGS)).toHaveLength(9);
    expect(Object.values(TABLE_HEADINGS).flat()).toHaveLength(26);
  });

  it.each(Object.entries(TABLE_HEADINGS))('見出し「%s」の行は、ちょうど仕様書のとおり', (heading, lines) => {
    expect(blockOf(weaponPaletteHeadings(), heading).lines).toEqual(lines);
  });
});

describe('変数の見出し（サタスペの仕様書「変数の見出し」）', () => {
  it('行は、ちょうど仕様書の 1 行', () => {
    expect(blockOf(weaponPaletteHeadings(), '変数').lines).toEqual(['//重傷=-{肉体重傷}-{精神重傷}']);
  });
});
