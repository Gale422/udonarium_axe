// 神我狩のパレットの案の単体テスト。
// 能動判定の行の並びと特性とタレントの表の行から、パレットの見出しのかたまりを作る処理を確かめる。
import { headingEntriesOf, HeadingEntry } from '@axe/domain/character/import/axe-notation';
import { paletteTextOf } from '@axe/domain/character/import/imported-palette-blocks';
import {
  KamigakariAttackKind,
  KamigakariAttackLine,
  KamigakariAttackPlan,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-attack-plan';
import { KamigakariTalent } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import { kamigakariPaletteBlocksOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-palette';

/** 武器のない、能動判定の行の並び */
const NO_ATTACKS: KamigakariAttackPlan = { accuracy: [], damage: [] };

/**
 * チャットパレットの見出しのかたまりを、作った順に並べて文にする。
 *
 * @param attacks 能動判定の行の並び
 * @param talentRows 特性とタレントの表の行
 * @returns チャットパレットの文
 */
const paletteOf = (attacks: KamigakariAttackPlan, talentRows: readonly HeadingEntry<KamigakariTalent>[]): string =>
  paletteTextOf(kamigakariPaletteBlocksOf(attacks, talentRows));

/**
 * 架空の、攻撃の武器 1 本の能動判定の行を作る。
 *
 * @param headingName 武器の表の行の見出しの名前
 * @param kind 攻撃の種類
 * @returns 能動判定の行
 */
const weapon = (headingName: string, kind: KamigakariAttackKind = 'physical'): KamigakariAttackLine => ({
  kind,
  source: 'weapon',
  weapon: headingName,
});

/**
 * 架空の、両手攻撃の能動判定の行を作る。
 *
 * @param headingNames 両手攻撃の武器の、武器の表の行の見出しの名前
 * @param kind 攻撃の種類
 * @returns 能動判定の行
 */
const dual = (headingNames: string[], kind: KamigakariAttackKind = 'physical'): KamigakariAttackLine => ({
  kind,
  source: 'dual',
  weapons: headingNames,
});

/**
 * 架空のタレントを作る。
 *
 * @param name 名前
 * @param values 変える値
 * @returns タレント（全部の列に値がある）
 */
const talent = (name: string, values: Partial<KamigakariTalent> = {}): KamigakariTalent => ({
  name,
  timing: '攻撃',
  range: '武器',
  target: '武器',
  cost: '偶',
  limit: '1/T',
  effect: '効果の文',
  source: 'メイン',
  ...values,
});

/**
 * パレットの、見出しのかたまりの行を取り出す。
 *
 * @param palette パレットの文
 * @param heading 見出し
 * @returns 見出しの行の次から、空の行の前までの行
 */
const blockLines = (palette: string, heading: string): string[] => {
  const lines = palette.split('\n');
  const start = lines.indexOf(`//--- ${heading}`);
  const end = lines.findIndex((line, index) => index > start && line.startsWith('//--- '));
  return lines
    .slice(start + 1, end === -1 ? undefined : end)
    .filter((line, index, all) => !(line === '' && index === all.length - 1));
};

describe('神我狩のコマのチャットパレット（仕様書「神我狩のコマのチャットパレット」）', () => {
  it('作る見出しのかたまりは、判定、判定（目標値）、受動判定、受動判定（目標値）、リソース操作、表、バフ操作、能動判定、特性とタレント（並びは比べない）', () => {
    const palette = paletteOf(NO_ATTACKS, headingEntriesOf([talent('試しの一撃')]));
    expect([...palette.split('\n').filter((line) => line.startsWith('//--- '))].sort()).toEqual(
      [
        '//--- 判定',
        '//--- 判定（目標値）',
        '//--- 受動判定',
        '//--- 受動判定（目標値）',
        '//--- リソース操作',
        '//--- 表',
        '//--- バフ操作',
        '//--- 能動判定',
        '//--- 特性とタレント',
      ].sort()
    );
  });

  it('特性とタレントがなければ、特性とタレントの見出しのかたまりを作らず、バフの残りを減らす行（&R-）はどこにも作らない', () => {
    const palette = paletteOf(NO_ATTACKS, []);
    expect(palette).not.toContain('//--- 特性とタレント');
    expect(palette).not.toContain('&R-');
  });
});

describe('神我狩の判定の見出しのかたまり（仕様書「神我狩の判定の見出しのかたまり」）', () => {
  it('能力値ごとに、判定値を足して >= で比べ、? と {目標値} の 2 組にする', () => {
    const palette = paletteOf(NO_ATTACKS, []);
    const abilities = ['体力', '敏捷', '知性', '精神', '幸運'];
    expect(blockLines(palette, '判定')).toEqual(abilities.map((name) => `2D6+{${name}}>=? 【${name}】判定`));
    expect(blockLines(palette, '判定（目標値）')).toEqual(
      abilities.map((name) => `2D6+{${name}}>={目標値} 【${name}】判定`)
    );
  });
});

describe('神我狩の受動判定の見出しのかたまり（仕様書「神我狩の受動判定の見出しのかたまり」）', () => {
  it('回避、抵抗、看破を > で比べ、物理は半減 1 回まで、魔法は半減 3 回までのダメージの適用の行を並べる', () => {
    const palette = paletteOf(NO_ATTACKS, []);
    expect(blockLines(palette, '受動判定')).toEqual([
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
    expect(blockLines(palette, '受動判定（目標値）')).toEqual([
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

describe('神我狩のリソース操作、表、バフ操作の見出しのかたまり（仕様書「神我狩のリソース操作の見出しのかたまり」「神我狩の表の見出しのかたまり」「神我狩のバフ操作の見出しのかたまり」）', () => {
  const palette = paletteOf(NO_ATTACKS, []);

  it('リソース操作: 霊力回復、物理超越、生命燃焼（生命燃焼時の生命力は見出しをたどる参照）、概念破壊', () => {
    expect(blockLines(palette, 'リソース操作')).toEqual([
      '4B6 霊力回復',
      ':霊紋-D6LZ 物理超越のコスト（上限3D）',
      ':霊紋-2D6LZ:生命力={戦闘能力値/基本/生命燃焼時の生命力}LZ 生命燃焼',
      ':霊紋-2D6LZ 概念破壊のコスト',
      '1D6 概念破壊の上昇ランク',
    ]);
  });

  it('表: 感情表、霊紋消費の代償表', () => {
    expect(blockLines(palette, '表')).toEqual(['ET 感情表', 'RT 霊紋消費の代償表']);
  });

  it('バフ操作: 自分用と対象用の書き方の例。バッドステータスの行は作らない', () => {
    expect(blockLines(palette, 'バフ操作')).toEqual([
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

describe('神我狩の能動判定の見出しのかたまり（仕様書「神我狩の能動判定の見出しのかたまり」「能動判定の行の並べ方と振り方」「神我狩のダメージの行の雛形」）', () => {
  it('攻撃の武器がなくても、【命中】【発動】の判定と、物D・魔D のダメージの雛形を置く', () => {
    expect(blockLines(paletteOf(NO_ATTACKS, []), '能動判定')).toEqual([
      '2D6+{命中}>=? 【命中】判定',
      '2D6+{発動}>=? 【発動】判定',
      'C(*+{物D}) 物理ダメージ',
      'C(*+{魔D}) 魔法ダメージ',
    ]);
  });

  it('命中判定の行を全部並べてからダメージの行を並べ、武器の行は表のセルを、両手攻撃の行は両手攻撃の値を読む', () => {
    const lines = [weapon('刀'), weapon('杖/改', 'magical'), dual(['刀', '杖/改'])];
    const plan: KamigakariAttackPlan = { accuracy: lines, damage: lines };
    expect(blockLines(paletteOf(plan, []), '能動判定')).toEqual([
      '2D6+{命中}>=? 【命中】判定',
      '2D6+{発動}>=? 【発動】判定',
      '2D6+{武器/刀/命中値}>=? 命中判定≪刀≫',
      '2D6+{武器/杖\\/改/命中値}>=? 発動判定≪杖/改≫',
      '2D6+{両手攻撃の命中値}>=? 命中判定≪刀≫≪杖/改≫',
      'C(*+{物D}) 物理ダメージ',
      'C(*+{魔D}) 魔法ダメージ',
      'C(*+{武器/刀/ダメージ値}) 物理ダメージ≪刀≫',
      'C(*+{武器/杖\\/改/ダメージ値}) 魔法ダメージ≪杖/改≫',
      'C(*+{両手攻撃のダメージ値}) 物理ダメージ≪刀≫≪杖/改≫',
    ]);
  });

  it('命中判定の並びとダメージの並びの行だけを、渡した順に書く', () => {
    const plan: KamigakariAttackPlan = {
      accuracy: [weapon('弓'), dual(['刀', '弓'], 'magical')],
      damage: [weapon('刀')],
    };
    expect(blockLines(paletteOf(plan, []), '能動判定')).toEqual([
      '2D6+{命中}>=? 【命中】判定',
      '2D6+{発動}>=? 【発動】判定',
      '2D6+{武器/弓/命中値}>=? 命中判定≪弓≫',
      '2D6+{両手攻撃の命中値}>=? 発動判定≪刀≫≪弓≫',
      'C(*+{物D}) 物理ダメージ',
      'C(*+{魔D}) 魔法ダメージ',
      'C(*+{武器/刀/ダメージ値}) 物理ダメージ≪刀≫',
    ]);
  });
});

describe('神我狩の特性とタレントの見出しのかたまり（仕様書「神我狩の特性とタレントの見出しのかたまり」「項目を並べた文の空の項目の省き方」）', () => {
  /** 表のセルの参照 */
  const cell = (row: string, column: string) => `{特性とタレント/${row}/${column}}`;

  it.each([
    [
      '全部の列に値がある',
      {},
      `≪技≫[取得元:${cell('技', '取得元')}]\\n[タイミング:${cell('技', 'タイミング')}][距離:${cell('技', '距離')}][対象:${cell('技', '対象')}]\\n[コスト:${cell('技', 'コスト')}][制限:${cell('技', '制限')}]\\n[効果]:${cell('技', '効果')}`,
    ],
    [
      '空の列の項目は省く',
      { source: '', range: '', limit: '' },
      `≪技≫\\n[タイミング:${cell('技', 'タイミング')}][対象:${cell('技', '対象')}]\\n[コスト:${cell('技', 'コスト')}]\\n[効果]:${cell('技', '効果')}`,
    ],
    [
      '中身が全部空の段は、改行の印ごと省く',
      { timing: '', range: '', target: '', effect: '' },
      `≪技≫[取得元:${cell('技', '取得元')}]\\n[コスト:${cell('技', 'コスト')}][制限:${cell('技', '制限')}]`,
    ],
    [
      '全部の列が空なら、名前だけ',
      { timing: '', range: '', target: '', cost: '', limit: '', effect: '', source: '' },
      '≪技≫',
    ],
  ])('%s', (_, values, expected) => {
    const palette = paletteOf(NO_ATTACKS, headingEntriesOf([talent('技', values)]));
    expect(blockLines(palette, '特性とタレント')).toEqual([expected]);
  });

  it('行の並びは渡した順で、名前は見出しの名前（参照の中の / は逃がす）', () => {
    const palette = paletteOf(
      NO_ATTACKS,
      headingEntriesOf([talent('技', { source: '' }), talent('A/B', { source: '' })])
    );
    expect(blockLines(palette, '特性とタレント').map((line) => line.split('\\n')[0])).toEqual(['≪技≫', '≪A/B≫']);
    expect(blockLines(palette, '特性とタレント')[1]).toContain('{特性とタレント/A\\/B/タイミング}');
  });
});
