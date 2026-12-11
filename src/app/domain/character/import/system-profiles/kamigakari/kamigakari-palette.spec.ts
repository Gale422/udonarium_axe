// 神我狩のパレットの作り方の単体テスト。
// 特性とタレントの行とゲームデータから、判定、受動判定、能動判定、リソース操作、特性とタレント、表、バフ操作の
// パレットの見出しを仕様書の順に作る処理を確かめる。能動判定の武器の行と両手攻撃の行は、キャラクターを通さずに作った
// ゲームデータで確かめ、行がゲームデータのグループの名前と項目の値で決まることを見る。
import {
  type PaletteBlock,
  type PaletteGroup,
  paletteTextOf,
} from '@axe/domain/character/import/imported-palette-blocks';
import type { PieceField, PieceGroup, PieceSection } from '@axe/domain/character/import/sheet-import-piece-contents';
import type { KamigakariTalent } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import { kamigakariPaletteHeadingsOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-palette';
import { kamigakariNamedRowsOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-contents';
import { kamigakariGameDataOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-sheet-layout';
import { KAMIGAKARI_TIMING_GROUP_NAMES } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-timing-group';
import { resourceCommandSites } from '@axe/domain/data/resource-command-words';
import {
  ARMS_TABLE_COLUMNS,
  charasheetKamigakariCharacterOf,
  kamigakariCharasheet,
} from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';
import { type SheetChange, withTable } from '@axe/testing/sheet-import/sheet-changes';

/** 武器のグループの項目の値。書かない値は攻撃の武器になる値 */
interface WeaponValues {
  /** 装備 */
  readonly equipped?: string;
  readonly category?: string;
  /** 命中値 */
  readonly accuracy?: string;
  /** ダメージ値 */
  readonly damage?: string;
}

/** 戦闘能力値のグループ「基本」の両手攻撃の項目の値 */
interface DualValues {
  /** 両手攻撃の命中値 */
  readonly accuracy: string;
  /** 両手攻撃のダメージ値 */
  readonly damage: string;
}

/** 能動判定の見出しの行の組。名前と、期待値と、能動判定の行を作る関数へ渡す引数の並び */
interface ActiveLinesCase {
  readonly name: string;
  readonly expected: string[];
  readonly params: [PieceSection[]];
}

/** 特性とタレントの見出しの中の見出しの組。名前と、期待値と、特性とタレントの中の見出しを作る関数へ渡す引数の並び */
interface TalentGroupsCase {
  readonly name: string;
  readonly expected: PaletteGroup[];
  readonly params: [KamigakariTalent[]];
}

/**
 * 値を 1 つ持つ項目を作る。
 *
 * @param kind 項目の種別
 * @param name 項目の名前
 * @param value 値
 * @param initial 初期値
 * @returns 項目
 */
const singleField = (kind: 'text' | 'number', name: string, value: string, initial = ''): PieceField => ({
  kind,
  name,
  settings: {},
  initial,
  value,
});

/**
 * ゲームデータの武器のグループを、キャラクターを通さずに型どおりに作る。
 * 項目は仕様書の武器のセクションの 9 つで、仕様書の順と種別と初期値。
 *
 * @param name グループの名前
 * @param values 項目の値。書かない値は、装備が「○」、カテゴリが「肉弾/剣」、命中値が「10」、ダメージ値が「7」
 * @returns 武器のグループ
 */
const weaponGroup = (name: string, values: WeaponValues = {}): PieceGroup => ({
  name,
  fields: [
    singleField('text', '装備', values.equipped ?? '○'),
    singleField('text', '用法', '片手', '片手'),
    singleField('text', 'カテゴリ', values.category ?? '肉弾/剣'),
    singleField('text', '距離', '近接'),
    singleField('text', '対象', '1体'),
    singleField('text', '抵抗時', ''),
    singleField('text', '命中値', values.accuracy ?? '10'),
    singleField('text', 'ダメージ値', values.damage ?? '7'),
    singleField('text', '備考', ''),
  ],
});

/**
 * 戦闘能力値のセクションを、キャラクターを通さずに型どおりに作る。
 * グループ「基本」の項目は仕様書の 10 の数値の項目で、仕様書の順。
 *
 * @param dual 両手攻撃の命中値とダメージ値
 * @returns 戦闘能力値のセクション
 */
const battleSection = (dual: DualValues): PieceSection => ({
  name: '戦闘能力値',
  groups: [
    {
      name: '基本',
      fields: [
        singleField('number', '命中', '9'),
        singleField('number', '回避', '8'),
        singleField('number', '発動', '5'),
        singleField('number', '抵抗', '6'),
        singleField('number', '看破', '5'),
        singleField('number', '物D', '5'),
        singleField('number', '魔D', '3'),
        singleField('number', '両手攻撃の命中値', dual.accuracy),
        singleField('number', '両手攻撃のダメージ値', dual.damage),
        singleField('number', '生命燃焼時の生命力', '9'),
      ],
    },
  ],
});

/**
 * 武器のグループを置いた武器のセクションを作る。
 *
 * @param groups 武器のグループ（武器のセクションの順）
 * @returns 武器のセクション
 */
const weaponSection = (groups: readonly PieceGroup[]): PieceSection => ({
  name: '武器',
  settings: { table: true },
  groups,
});

/** 両手攻撃の命中値とダメージ値がどちらも空でない値 */
const DUAL: DualValues = { accuracy: '12', damage: '9' };

/**
 * 戦闘能力値のセクションと武器のセクションを仕様書の順に並べたゲームデータを作る。
 *
 * @param weapons 武器のグループ（武器のセクションの順）
 * @param dual 両手攻撃の命中値とダメージ値
 * @returns ゲームデータ
 */
const gameDataOf = (weapons: readonly PieceGroup[], dual: DualValues = DUAL): PieceSection[] => [
  battleSection(dual),
  weaponSection(weapons),
];

/**
 * 名前とタイミングのほかの値が決まった、架空の特性とタレントの行を作る。
 *
 * @param name 名前
 * @param timing タイミング
 * @returns 特性とタレントの行
 */
const talent = (name: string, timing: string): KamigakariTalent => ({
  name,
  timing,
  range: '自身',
  target: '自身',
  cost: 'なし',
  limit: '1/R',
  effect: '試しの効果。',
  source: 'メイン',
});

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
 * 架空のシートに変える道具をかけ、キャラクターと表の名前のある行とゲームデータを通してパレットの見出しを作る。
 *
 * @param changes 変える道具
 * @returns パレットの見出し（仕様書の順）
 */
const sheetPaletteHeadingsOf = (...changes: SheetChange[]): PaletteBlock[] => {
  const character = charasheetKamigakariCharacterOf(kamigakariCharasheet(...changes));
  const rows = kamigakariNamedRowsOf(character);
  return kamigakariPaletteHeadingsOf(rows.talents, kamigakariGameDataOf(character, rows));
};

/**
 * 特性とタレントの行のないゲームデータからパレットの見出しを作り、能動判定の見出しの行を取り出す。
 *
 * @param gameData ゲームデータ
 * @returns 能動判定の見出しの行
 */
const activeLinesOf = (gameData: readonly PieceSection[]): readonly string[] =>
  blockOf(kamigakariPaletteHeadingsOf([], gameData), '能動判定').lines;

/**
 * 武器のグループのないゲームデータと特性とタレントの行からパレットの見出しを作り、特性とタレントの見出しを取り出す。
 *
 * @param talents 特性とタレントの行（特性とタレントのセクションの順）
 * @returns 特性とタレントの見出し
 */
const talentBlockOf = (talents: readonly KamigakariTalent[]): PaletteBlock =>
  blockOf(kamigakariPaletteHeadingsOf(talents, gameDataOf([])), '特性とタレント');

/**
 * 武器のグループのないゲームデータと特性とタレントの行からパレットの見出しを作り、特性とタレントの見出しの中の見出しを取り出す。
 *
 * @param talents 特性とタレントの行（特性とタレントのセクションの順）
 * @returns 特性とタレントの見出しの中の見出し（並んだ順）
 */
const talentGroupsOf = (talents: readonly KamigakariTalent[]): readonly PaletteGroup[] =>
  talentBlockOf(talents).groups ?? [];

/** 能動判定の見出しの、命中判定の雛形の行 */
const ACCURACY_TEMPLATE = ['2D6+{命中}>=? 【命中】判定', '2D6+{発動}>=? 【発動】判定'];

/** 能動判定の見出しの、ダメージの雛形の行 */
const DAMAGE_TEMPLATE = ['C(*+{物D}) 物理ダメージ', 'C(*+{魔D}) 魔法ダメージ'];

/**
 * 能動判定の見出しの行を、雛形の行の後ろに置く命中判定の行とダメージの行から作る。
 *
 * @param accuracyLines 命中判定の雛形の行の後ろに置く行
 * @param damageLines ダメージの雛形の行の後ろに置く行
 * @returns 能動判定の見出しの行
 */
const activeLines = (accuracyLines: readonly string[], damageLines: readonly string[]): string[] => [
  ...ACCURACY_TEMPLATE,
  ...accuracyLines,
  ...DAMAGE_TEMPLATE,
  ...damageLines,
];

/**
 * 名前に参照で逃がす文字のない、物理の攻撃の武器の命中判定の行を作る。
 *
 * @param name 武器のグループの名前
 * @returns 命中判定の行
 */
const physicalAccuracyLine = (name: string): string => `2D6+{武器/${name}/命中値}>=? 命中判定≪${name}≫`;

/**
 * 名前に参照で逃がす文字のない、物理の攻撃の武器のダメージの行を作る。
 *
 * @param name 武器のグループの名前
 * @returns ダメージの行
 */
const physicalDamageLine = (name: string): string => `C(*+{武器/${name}/ダメージ値}) 物理ダメージ≪${name}≫`;

/**
 * 特性とタレントの説明の項目を読む行を作る。
 *
 * @param name 名前に参照で逃がす文字のない特性とタレントの名前
 * @returns 特性とタレントの行
 */
const talentLine = (name: string): string => `{特性とタレント/基本/${name}}`;

/** 仕様書のチャットパレットの見出し（仕様書の順） */
const PALETTE_HEADINGS: readonly string[] = [
  '判定',
  '判定（目標値）',
  '受動判定',
  '受動判定（目標値）',
  '能動判定',
  'リソース操作',
  '特性とタレント',
  '表',
  'バフ操作',
];

/** 架空の武器のグループ。装備した肉弾/剣と魔法の武器と盾 */
const WEAPON_GROUPS: readonly PieceGroup[] = [
  weaponGroup('試しの剣'),
  weaponGroup('試しの杖', { category: '魔法', accuracy: '6', damage: '5' }),
  weaponGroup('試しの盾', { category: '盾', accuracy: '', damage: '' }),
];

/** 架空の特性とタレントの行。タイミングが攻撃と常時と開始 */
const TALENTS: readonly KamigakariTalent[] = [
  talent('試しの一撃', '攻撃'),
  talent('試しの守り', '常時'),
  talent('試しの構え', '開始'),
];

/**
 * 架空の武器のグループと特性とタレントの行からパレットの見出しを作る。
 *
 * @returns パレットの見出し（仕様書の順）
 */
const paletteHeadings = (): PaletteBlock[] => kamigakariPaletteHeadingsOf(TALENTS, gameDataOf(WEAPON_GROUPS));

/** 架空の武器のグループと特性とタレントの行のときのパレットの全文 */
const EXPECTED_PALETTE = `//--- 判定
2D6+{体力}>=? 【体力】判定
2D6+{敏捷}>=? 【敏捷】判定
2D6+{知性}>=? 【知性】判定
2D6+{精神}>=? 【精神】判定
2D6+{幸運}>=? 【幸運】判定

//--- 判定（目標値）
2D6+{体力}>={目標値} 【体力】判定
2D6+{敏捷}>={目標値} 【敏捷】判定
2D6+{知性}>={目標値} 【知性】判定
2D6+{精神}>={目標値} 【精神】判定
2D6+{幸運}>={目標値} 【幸運】判定

//--- 受動判定
2D6+{回避}>? 【回避】判定
2D6+{抵抗}>? 【抵抗】判定
2D6+{看破}>? 【看破】判定
:生命力-(-{装甲})LZ 物理ダメージ適用
:生命力-(-{装甲})/2CLZ 物理ダメージ適用（半減1回）
:生命力-(-{結界})LZ 魔法ダメージ適用
:生命力-(-{結界})/2CLZ 魔法ダメージ適用（半減1回）
:生命力-(-{結界})/4CLZ 魔法ダメージ適用（半減2回）
:生命力-(-{結界})/8CLZ 魔法ダメージ適用（半減3回）

//--- 受動判定（目標値）
2D6+{回避}>{目標値} 【回避】判定
2D6+{抵抗}>{目標値} 【抵抗】判定
2D6+{看破}>{目標値} 【看破】判定
:生命力-({目標値}-{装甲})LZ 物理ダメージ適用
:生命力-({目標値}-{装甲})/2CLZ 物理ダメージ適用（半減1回）
:生命力-({目標値}-{結界})LZ 魔法ダメージ適用
:生命力-({目標値}-{結界})/2CLZ 魔法ダメージ適用（半減1回）
:生命力-({目標値}-{結界})/4CLZ 魔法ダメージ適用（半減2回）
:生命力-({目標値}-{結界})/8CLZ 魔法ダメージ適用（半減3回）

//--- 能動判定
2D6+{命中}>=? 【命中】判定
2D6+{発動}>=? 【発動】判定
2D6+{武器/試しの剣/命中値}>=? 命中判定≪試しの剣≫
2D6+{武器/試しの杖/命中値}>=? 発動判定≪試しの杖≫
2D6+{両手攻撃の命中値}>=? 命中判定≪試しの剣≫≪試しの杖≫
C(*+{物D}) 物理ダメージ
C(*+{魔D}) 魔法ダメージ
C(*+{武器/試しの剣/ダメージ値}) 物理ダメージ≪試しの剣≫
C(*+{武器/試しの杖/ダメージ値}) 魔法ダメージ≪試しの杖≫
C(*+{両手攻撃のダメージ値}) 物理ダメージ≪試しの剣≫≪試しの杖≫

//--- リソース操作
4B6 霊力回復
:霊紋-D6 物理超越のコスト（上限3D）
:霊紋-2D6 :生命力={戦闘能力値/基本/生命燃焼時の生命力}LZ 生命燃焼
:霊紋-2D6 概念破壊のコスト
1D6 概念破壊の上昇ランク

//--- 特性とタレント
■【開始】
{特性とタレント/基本/試しの構え}

■【攻撃】
{特性とタレント/基本/試しの一撃}

■【常時】
{特性とタレント/基本/試しの守り}

//--- 表
ET 感情表
RT 霊紋消費の代償表

//--- バフ操作
&!バフ名/項目/+/量/R数 値を動かすバフ
&バフ名/効果/R数 覚え書きのバフ
&バフ名- バフを外す
&*- バフをすべて外す

t&!バフ名/項目/+/量/R数 対象に値を動かすバフ
t&バフ名/効果/R数 対象に覚え書きのバフ
t&バフ名- 対象のバフを外す`;

describe('チャットパレット（神我狩の仕様書「チャットパレット」）', () => {
  it('並べる前の見出しは、ちょうど仕様書の 9 つの見出しを仕様書の順に並べ、見出しの中の見出しを持つのは特性とタレントだけ', () => {
    const headings = paletteHeadings();
    expect(headings.map((block) => block.heading)).toEqual(PALETTE_HEADINGS);
    expect(headings.filter((block) => (block.groups ?? []).length > 0).map((block) => block.heading)).toEqual([
      '特性とタレント',
    ]);
  });

  it('架空の武器のグループと特性とタレントの行のパレットの文は、仕様書の行のとおり', () => {
    expect(paletteTextOf(paletteHeadings())).toBe(EXPECTED_PALETTE);
  });
});

describe('判定の見出し（神我狩の仕様書「判定の見出し」）', () => {
  it('「判定」と「判定（目標値）」の行は、能力値ごとに判定値を足して >= で比べ、? と {目標値} の 2 組にする', () => {
    const headings = paletteHeadings();
    const abilities = ['体力', '敏捷', '知性', '精神', '幸運'];
    expect(blockOf(headings, '判定').lines).toEqual(abilities.map((name) => `2D6+{${name}}>=? 【${name}】判定`));
    expect(blockOf(headings, '判定（目標値）').lines).toEqual(
      abilities.map((name) => `2D6+{${name}}>={目標値} 【${name}】判定`)
    );
  });
});

describe('受動判定の見出し（神我狩の仕様書「受動判定の見出し」）', () => {
  it('「受動判定」と「受動判定（目標値）」の行は、ちょうど仕様書のとおり', () => {
    const headings = paletteHeadings();
    expect(blockOf(headings, '受動判定').lines).toEqual([
      '2D6+{回避}>? 【回避】判定',
      '2D6+{抵抗}>? 【抵抗】判定',
      '2D6+{看破}>? 【看破】判定',
      ':生命力-(-{装甲})LZ 物理ダメージ適用',
      ':生命力-(-{装甲})/2CLZ 物理ダメージ適用（半減1回）',
      ':生命力-(-{結界})LZ 魔法ダメージ適用',
      ':生命力-(-{結界})/2CLZ 魔法ダメージ適用（半減1回）',
      ':生命力-(-{結界})/4CLZ 魔法ダメージ適用（半減2回）',
      ':生命力-(-{結界})/8CLZ 魔法ダメージ適用（半減3回）',
    ]);
    expect(blockOf(headings, '受動判定（目標値）').lines).toEqual([
      '2D6+{回避}>{目標値} 【回避】判定',
      '2D6+{抵抗}>{目標値} 【抵抗】判定',
      '2D6+{看破}>{目標値} 【看破】判定',
      ':生命力-({目標値}-{装甲})LZ 物理ダメージ適用',
      ':生命力-({目標値}-{装甲})/2CLZ 物理ダメージ適用（半減1回）',
      ':生命力-({目標値}-{結界})LZ 魔法ダメージ適用',
      ':生命力-({目標値}-{結界})/2CLZ 魔法ダメージ適用（半減1回）',
      ':生命力-({目標値}-{結界})/4CLZ 魔法ダメージ適用（半減2回）',
      ':生命力-({目標値}-{結界})/8CLZ 魔法ダメージ適用（半減3回）',
    ]);
  });
});

describe('能動判定の見出し（神我狩の仕様書「能動判定の見出し」）', () => {
  it('仕様書の例の、カテゴリが肉弾/剣の 2 つの武器を装備したシートのコマの行は、ちょうど仕様書の例の 10 行', () => {
    const headings = sheetPaletteHeadingsOf(
      withTable(ARMS_TABLE_COLUMNS, [
        ['試しの剣', '1', '0', '1', '近接', '1体', '', '10', '7', ''],
        ['試しの短剣', '1', '0', '1', '近接', '1体', '', '9', '6', ''],
      ])
    );
    expect(blockOf(headings, '能動判定').lines).toEqual([
      '2D6+{命中}>=? 【命中】判定',
      '2D6+{発動}>=? 【発動】判定',
      '2D6+{武器/試しの剣/命中値}>=? 命中判定≪試しの剣≫',
      '2D6+{武器/試しの短剣/命中値}>=? 命中判定≪試しの短剣≫',
      '2D6+{両手攻撃の命中値}>=? 命中判定≪試しの剣≫≪試しの短剣≫',
      'C(*+{物D}) 物理ダメージ',
      'C(*+{魔D}) 魔法ダメージ',
      'C(*+{武器/試しの剣/ダメージ値}) 物理ダメージ≪試しの剣≫',
      'C(*+{武器/試しの短剣/ダメージ値}) 物理ダメージ≪試しの短剣≫',
      'C(*+{両手攻撃のダメージ値}) 物理ダメージ≪試しの剣≫≪試しの短剣≫',
    ]);
  });

  it.each<ActiveLinesCase>([
    { name: '武器のグループのないゲームデータ', expected: activeLines([], []), params: [gameDataOf([])] },
  ])('$name の能動判定の行は、命中判定とダメージの雛形の 4 行だけ（境界値）', ({ expected, params }) => {
    const actual = activeLinesOf(...params);
    expect(actual).toEqual(expected);
  });
});

describe('攻撃の武器ごとの行（神我狩の仕様書「攻撃の武器ごとの行」）', () => {
  it.each<ActiveLinesCase>([
    {
      name: '装備した肉弾/剣の武器 a のゲームデータ',
      expected: activeLines([physicalAccuracyLine('a')], [physicalDamageLine('a')]),
      params: [gameDataOf([weaponGroup('a')])],
    },
    {
      name: '装備した魔法の武器 a のゲームデータ',
      expected: activeLines(['2D6+{武器/a/命中値}>=? 発動判定≪a≫'], ['C(*+{武器/a/ダメージ値}) 魔法ダメージ≪a≫']),
      params: [gameDataOf([weaponGroup('a', { category: '魔法' })])],
    },
  ])(
    '$name の能動判定の行は、雛形の行の後ろに、攻撃の武器のグループの項目を読む行を名前と一緒に置く（代表的な値）',
    ({ expected, params }) => {
      const actual = activeLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<ActiveLinesCase>([
    {
      name: 'グループの名前が a/b の武器のゲームデータ',
      expected: activeLines(
        ['2D6+{武器/a\\/b/命中値}>=? 命中判定≪a/b≫'],
        ['C(*+{武器/a\\/b/ダメージ値}) 物理ダメージ≪a/b≫']
      ),
      params: [gameDataOf([weaponGroup('a/b')])],
    },
  ])(
    '$name の能動判定の行は、参照の中では / の前に \\ を付け、≪≫ の中は書かれたまま（特殊ケース）',
    ({ expected, params }) => {
      const actual = activeLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<ActiveLinesCase>([
    {
      name: '命中値とダメージ値が空白だけの武器 a のゲームデータ',
      expected: activeLines([physicalAccuracyLine('a')], [physicalDamageLine('a')]),
      params: [gameDataOf([weaponGroup('a', { accuracy: ' ', damage: ' ' })])],
    },
  ])(
    '$name の能動判定の行は、空白だけの値も空でない値なので、命中判定の行とダメージの行を作る（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = activeLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<ActiveLinesCase>([
    // 「命中値が空でない」を破る
    {
      name: '命中値が空の文字の武器 a のゲームデータ',
      expected: activeLines([], [physicalDamageLine('a')]),
      params: [gameDataOf([weaponGroup('a', { accuracy: '' })])],
    },
    // 「ダメージ値が空でない」を破る
    {
      name: 'ダメージ値が空の文字の武器 a のゲームデータ',
      expected: activeLines([physicalAccuracyLine('a')], []),
      params: [gameDataOf([weaponGroup('a', { damage: '' })])],
    },
  ])('定義の外の $name には、空の値の項目を読む行を作らない（エラーケース）', ({ expected, params }) => {
    const actual = activeLinesOf(...params);
    expect(actual).toEqual(expected);
  });
});

describe('両手攻撃の行（神我狩の仕様書「両手攻撃の行」）', () => {
  it.each<ActiveLinesCase>([
    {
      name: '装備した肉弾/剣の武器 a と b のゲームデータ',
      expected: activeLines(
        [physicalAccuracyLine('a'), physicalAccuracyLine('b'), '2D6+{両手攻撃の命中値}>=? 命中判定≪a≫≪b≫'],
        [physicalDamageLine('a'), physicalDamageLine('b'), 'C(*+{両手攻撃のダメージ値}) 物理ダメージ≪a≫≪b≫']
      ),
      params: [gameDataOf([weaponGroup('a'), weaponGroup('b')])],
    },
  ])(
    '$name の能動判定の行は、命中判定とダメージの攻撃の武器ごとの行の後ろに、両手攻撃の値を読む行を置く（代表的な値）',
    ({ expected, params }) => {
      const actual = activeLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<ActiveLinesCase>([
    {
      name: '攻撃の武器が a と b と c の 3 つなら、両手攻撃の行の名前は最初と最後の攻撃の武器の名前だけを並べる',
      expected: activeLines(
        [
          physicalAccuracyLine('a'),
          physicalAccuracyLine('b'),
          physicalAccuracyLine('c'),
          '2D6+{両手攻撃の命中値}>=? 命中判定≪a≫≪c≫',
        ],
        [
          physicalDamageLine('a'),
          physicalDamageLine('b'),
          physicalDamageLine('c'),
          'C(*+{両手攻撃のダメージ値}) 物理ダメージ≪a≫≪c≫',
        ]
      ),
      params: [gameDataOf([weaponGroup('a'), weaponGroup('b'), weaponGroup('c')])],
    },
    {
      name: '最初の攻撃の武器 a が魔法で最後の b が肉弾/剣なら、両手攻撃の行は魔法の判定の名前とダメージの名前',
      expected: activeLines(
        ['2D6+{武器/a/命中値}>=? 発動判定≪a≫', physicalAccuracyLine('b'), '2D6+{両手攻撃の命中値}>=? 発動判定≪a≫≪b≫'],
        [
          'C(*+{武器/a/ダメージ値}) 魔法ダメージ≪a≫',
          physicalDamageLine('b'),
          'C(*+{両手攻撃のダメージ値}) 魔法ダメージ≪a≫≪b≫',
        ]
      ),
      params: [gameDataOf([weaponGroup('a', { category: '魔法' }), weaponGroup('b')])],
    },
    {
      name: '最初の攻撃の武器 a が肉弾/剣で最後の b が魔法なら、両手攻撃の行は物理の判定の名前とダメージの名前',
      expected: activeLines(
        [physicalAccuracyLine('a'), '2D6+{武器/b/命中値}>=? 発動判定≪b≫', '2D6+{両手攻撃の命中値}>=? 命中判定≪a≫≪b≫'],
        [
          physicalDamageLine('a'),
          'C(*+{武器/b/ダメージ値}) 魔法ダメージ≪b≫',
          'C(*+{両手攻撃のダメージ値}) 物理ダメージ≪a≫≪b≫',
        ]
      ),
      params: [gameDataOf([weaponGroup('a'), weaponGroup('b', { category: '魔法' })])],
    },
    {
      name: '装備した盾 s と攻撃の武器 a と装備していない n と攻撃の武器 b の順なら、両手攻撃の行は攻撃の武器 a と b で作る',
      expected: activeLines(
        [physicalAccuracyLine('a'), physicalAccuracyLine('b'), '2D6+{両手攻撃の命中値}>=? 命中判定≪a≫≪b≫'],
        [physicalDamageLine('a'), physicalDamageLine('b'), 'C(*+{両手攻撃のダメージ値}) 物理ダメージ≪a≫≪b≫']
      ),
      params: [
        gameDataOf([
          weaponGroup('s', { category: '盾' }),
          weaponGroup('a'),
          weaponGroup('n', { equipped: '' }),
          weaponGroup('b'),
        ]),
      ],
    },
    {
      name: '命中値とダメージ値が空の文字の攻撃の武器 a も攻撃の武器なので、a と b の両手攻撃の行を作る',
      expected: activeLines(
        [physicalAccuracyLine('b'), '2D6+{両手攻撃の命中値}>=? 命中判定≪a≫≪b≫'],
        [physicalDamageLine('b'), 'C(*+{両手攻撃のダメージ値}) 物理ダメージ≪a≫≪b≫']
      ),
      params: [gameDataOf([weaponGroup('a', { accuracy: '', damage: '' }), weaponGroup('b')])],
    },
  ])('$name（間違えやすいケース）', ({ expected, params }) => {
    const actual = activeLinesOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<ActiveLinesCase>([
    // 「攻撃の武器が 2 つ以上ある」を破る
    {
      name: '攻撃の武器 a と装備した盾 s のゲームデータ',
      expected: activeLines([physicalAccuracyLine('a')], [physicalDamageLine('a')]),
      params: [gameDataOf([weaponGroup('a'), weaponGroup('s', { category: '盾' })])],
    },
    // 「両手攻撃の命中値が空でない」を破る
    {
      name: '両手攻撃の命中値が空の文字のゲームデータ',
      expected: activeLines(
        [physicalAccuracyLine('a'), physicalAccuracyLine('b')],
        [physicalDamageLine('a'), physicalDamageLine('b'), 'C(*+{両手攻撃のダメージ値}) 物理ダメージ≪a≫≪b≫']
      ),
      params: [gameDataOf([weaponGroup('a'), weaponGroup('b')], { accuracy: '', damage: '9' })],
    },
    // 「両手攻撃のダメージ値が空でない」を破る
    {
      name: '両手攻撃のダメージ値が空の文字のゲームデータ',
      expected: activeLines(
        [physicalAccuracyLine('a'), physicalAccuracyLine('b'), '2D6+{両手攻撃の命中値}>=? 命中判定≪a≫≪b≫'],
        [physicalDamageLine('a'), physicalDamageLine('b')]
      ),
      params: [gameDataOf([weaponGroup('a'), weaponGroup('b')], { accuracy: '12', damage: '' })],
    },
    // 「両手攻撃の値の項目がある」を破る（戦闘能力値のセクションがない）
    {
      name: '戦闘能力値のセクションのないゲームデータ',
      expected: activeLines(
        [physicalAccuracyLine('a'), physicalAccuracyLine('b')],
        [physicalDamageLine('a'), physicalDamageLine('b')]
      ),
      params: [[weaponSection([weaponGroup('a'), weaponGroup('b')])]],
    },
  ])('定義の外の $name には、破った決まりの両手攻撃の行を作らない（エラーケース）', ({ expected, params }) => {
    const actual = activeLinesOf(...params);
    expect(actual).toEqual(expected);
  });
});

describe('リソース操作の見出し（神我狩の仕様書「リソース操作の見出し」）', () => {
  it('行は、ちょうど仕様書の 5 行で、生命燃焼時の生命力は見出しをたどる参照で読む', () => {
    expect(blockOf(paletteHeadings(), 'リソース操作').lines).toEqual([
      '4B6 霊力回復',
      ':霊紋-D6 物理超越のコスト（上限3D）',
      ':霊紋-2D6 :生命力={戦闘能力値/基本/生命燃焼時の生命力}LZ 生命燃焼',
      ':霊紋-2D6 概念破壊のコスト',
      '1D6 概念破壊の上昇ランク',
    ]);
  });

  it('生命燃焼の行は、アックスのリソース操作の読み方で、霊紋の操作と生命力の操作の 2 つに分かれる', () => {
    const lifeBurn = blockOf(paletteHeadings(), 'リソース操作').lines.find((line) => line.endsWith(' 生命燃焼')) ?? '';
    expect(resourceCommandSites(lifeBurn).resources.map((site) => site.command)).toEqual([
      ':霊紋-2D6',
      ':生命力={戦闘能力値/基本/生命燃焼時の生命力}LZ',
    ]);
  });
});

describe('特性とタレントの見出し（神我狩の仕様書「特性とタレントの見出し」）', () => {
  /** 仕様書の例の特性とタレント。タイミングが開始の試しの技、攻撃の試しの一撃、開始の試しの構え、空の試しの奥義の順 */
  const SPEC_EXAMPLE_TALENTS = [
    talent('試しの技', '開始'),
    talent('試しの一撃', '攻撃'),
    talent('試しの構え', '開始'),
    talent('試しの奥義', ''),
  ];

  it('特性とタレントの見出しは、行を持たず、中の見出しだけを持つ', () => {
    expect(talentBlockOf([talent('試しの技', '開始')]).lines).toEqual([]);
  });

  it('仕様書の例の特性とタレントの見出しの文は、仕様書の例の行のとおり', () => {
    expect(paletteTextOf([talentBlockOf(SPEC_EXAMPLE_TALENTS)])).toBe(
      [
        '//--- 特性とタレント',
        '■【開始】',
        '{特性とタレント/基本/試しの技}',
        '{特性とタレント/基本/試しの構え}',
        '',
        '■【攻撃】',
        '{特性とタレント/基本/試しの一撃}',
        '',
        '■【その他】',
        '{特性とタレント/基本/試しの奥義}',
      ].join('\n')
    );
  });

  it.each<TalentGroupsCase>([
    {
      name: '仕様書の例の、タイミングが開始の試しの技と攻撃の試しの一撃と開始の試しの構えと空の試しの奥義の順の特性とタレント',
      expected: [
        { heading: '【開始】', lines: [talentLine('試しの技'), talentLine('試しの構え')] },
        { heading: '【攻撃】', lines: [talentLine('試しの一撃')] },
        { heading: '【その他】', lines: [talentLine('試しの奥義')] },
      ],
      params: [SPEC_EXAMPLE_TALENTS],
    },
    {
      name: '8 つのまとまりのタイミングの特性とタレントを、まとまりの逆の順に並べた特性とタレント',
      expected: KAMIGAKARI_TIMING_GROUP_NAMES.map((name) => ({
        heading: `【${name}】`,
        lines: [talentLine(`${name}の技`)],
      })),
      params: [[...KAMIGAKARI_TIMING_GROUP_NAMES].reverse().map((timing) => talent(`${timing}の技`, timing))],
    },
  ])(
    '$name は、まとまりの順に【まとまりの名前】の中の見出しを作り、説明の項目を読む行を渡した順に並べる（代表的な値）',
    ({ expected, params }) => {
      const actual = talentGroupsOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<TalentGroupsCase>([
    {
      name: '特性とタレントが 1 つなら、中の見出しは 1 つ',
      expected: [{ heading: '【開始】', lines: [talentLine('試しの技')] }],
      params: [[talent('試しの技', '開始')]],
    },
  ])('$name（境界値）', ({ expected, params }) => {
    const actual = talentGroupsOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<TalentGroupsCase>([
    {
      name: '特性とタレントの名前が a/b なら、参照の中では / の前に \\ を付ける',
      expected: [{ heading: '【開始】', lines: ['{特性とタレント/基本/a\\/b}'] }],
      params: [[talent('a/b', '開始')]],
    },
  ])('$name（特殊ケース）', ({ expected, params }) => {
    const actual = talentGroupsOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<TalentGroupsCase>([
    {
      name: '同じ名前の 2 つの特性とタレントも、行ごとに 1 行ずつ作る',
      expected: [
        { heading: '【開始】', lines: [talentLine('試しの技')] },
        { heading: '【攻撃】', lines: [talentLine('試しの技')] },
      ],
      params: [[talent('試しの技', '開始'), talent('試しの技', '攻撃')]],
    },
    {
      name: 'タイミングが「その他」と空と「判定直前」の特性とタレントは、渡した順に 1 つの【その他】の中の見出しに並ぶ',
      expected: [{ heading: '【その他】', lines: [talentLine('a'), talentLine('b'), talentLine('c')] }],
      params: [[talent('a', 'その他'), talent('b', ''), talent('c', '判定直前')]],
    },
  ])('$name（間違えやすいケース）', ({ expected, params }) => {
    const actual = talentGroupsOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<{ expected: string[]; params: [KamigakariTalent[], PieceSection[]] }>([
    // 「特性とタレントのセクションがある」を破る
    {
      expected: [
        '判定',
        '判定（目標値）',
        '受動判定',
        '受動判定（目標値）',
        '能動判定',
        'リソース操作',
        '表',
        'バフ操作',
      ],
      params: [[], gameDataOf(WEAPON_GROUPS)],
    },
  ])(
    '特性とタレントの行が定義の外の $params.0 なら、パレットの見出しに特性とタレントの見出しを作らない（エラーケース）',
    ({ expected, params }) => {
      const actual = kamigakariPaletteHeadingsOf(...params).map((block) => block.heading);
      expect(actual).toEqual(expected);
    }
  );
});

describe('表の見出し（神我狩の仕様書「表の見出し」）', () => {
  it('行は、ちょうど仕様書の 2 行', () => {
    expect(blockOf(paletteHeadings(), '表').lines).toEqual(['ET 感情表', 'RT 霊紋消費の代償表']);
  });
});

describe('バフ操作の見出し（神我狩の仕様書「バフ操作の見出し」）', () => {
  it('行は、空の行も含めて、ちょうど仕様書のとおり', () => {
    expect(blockOf(paletteHeadings(), 'バフ操作').lines).toEqual([
      '&!バフ名/項目/+/量/R数 値を動かすバフ',
      '&バフ名/効果/R数 覚え書きのバフ',
      '&バフ名- バフを外す',
      '&*- バフをすべて外す',
      '',
      't&!バフ名/項目/+/量/R数 対象に値を動かすバフ',
      't&バフ名/効果/R数 対象に覚え書きのバフ',
      't&バフ名- 対象のバフを外す',
    ]);
  });
});
