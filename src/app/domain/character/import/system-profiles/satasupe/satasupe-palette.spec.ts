// サタスペのパレットの案の単体テスト。
// 武器から、パレットの見出しのかたまりと行を書く処理を確かめる。
import { paletteTextOf } from '@axe/domain/character/import/imported-palette-blocks';
import { SatasupeWeapon } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import { satasupePaletteBlocksOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-palette';
import { weaponRowsOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-reference-names';
import { paletteVariableSite } from '@axe/domain/chat/chat-palette';
import { paletteCommandGroups } from '@axe/domain/chat/palette-rows';
import { blockTextsOf } from '@axe/testing/sheet-import/palette-block-texts';

/**
 * 武器を作る。
 *
 * @param values 武器の値（ないものは空）
 * @returns 武器
 */
const weapon = (values: Partial<SatasupeWeapon>): SatasupeWeapon => ({
  place: 'worn',
  name: '',
  accuracy: '',
  damage: '',
  range: '',
  notes: '',
  critical: null,
  ...values,
});

/**
 * 武器の行の名前を決めて、パレットの文を書く。
 *
 * @param weapons 武器（シートの順）
 * @returns パレットの文
 */
const paletteOf = (weapons: readonly SatasupeWeapon[]): string =>
  paletteTextOf(satasupePaletteBlocksOf(weaponRowsOf(weapons)));

/** 手で攻撃を書くための雛形の行 */
const ATTACK_TEMPLATE = ['({攻撃力}{重傷}+0)R>=5[,{ファンブル率},13] 命中判定', 'C(+0) ダメージ'];

/** 架空の武器 3 つ（置き場所は、身に着けている・乗物・アジト） */
const WEAPONS = [
  weapon({ name: '架空の拳銃', accuracy: '7', damage: '+5', range: '射撃', notes: '暗器、必殺12', critical: 12 }),
  weapon({ place: 'vehicle', name: '架空のバット', accuracy: '８', damage: '+〔破壊力〕+1', range: '格闘' }),
  weapon({ place: 'hideout', name: '架空の猟銃', accuracy: '9', damage: '6', range: '射撃', notes: '両手 超遠' }),
];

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

/**
 * パレットの攻撃の見出しのかたまりの行を、アックスのパレットの見出しのまとめ方で取り出す。
 *
 * @param palette パレットの文
 * @returns 攻撃の見出しの下の送れる行。かたまりがなければ空
 */
const attackLinesOf = (palette: string): readonly string[] =>
  paletteCommandGroups(palette.split('\n')).find((group) => group.heading === '攻撃')?.lines ?? [];

describe('サタスペのコマのチャットパレット（仕様書「サタスペのコマのチャットパレット」と、その下の見出しのかたまり）', () => {
  it('仕様書のとおりの見出しのかたまりと行を作る（かたまりの並びは比べない）', () => {
    const headings = satasupePaletteBlocksOf(weaponRowsOf(WEAPONS)).map((block) => block.heading);
    expect(blockTextsOf(paletteOf(WEAPONS), headings)).toEqual(blockTextsOf(EXPECTED_PALETTE, headings));
  });

  it('リソースの操作には、すべて LZ を付ける', () => {
    const operations = paletteOf(WEAPONS).match(/:[^:\s]+/g) ?? [];
    expect(operations.length).toBeGreaterThan(0);
    expect(operations.filter((operation) => !operation.endsWith('LZ'))).toEqual([]);
  });

  it('見出しの行は、アックスのパレットが変数の行として読まない', () => {
    const headings = paletteOf(WEAPONS)
      .split('\n')
      .filter((line) => line.startsWith('//---'));
    expect(headings.map(paletteVariableSite).every((site) => site === null)).toBe(true);
  });
});

describe('サタスペの攻撃の見出しのかたまり（仕様書「サタスペの攻撃の見出しのかたまり」「サタスペのコマに載せる文字」）', () => {
  it.each([
    ['武器がない', []],
    ['命中もダメージも空の武器だけ', [weapon({ name: 'a', range: '格闘' })]],
  ])('武器の行が 1 つもなくても、かたまりを作り、雛形の行だけを置く（%s）', (_case, weapons) => {
    expect(attackLinesOf(paletteOf(weapons))).toEqual(ATTACK_TEMPLATE);
  });

  it('置き場所（身に着けている・乗物・アジト）によらず、全部の武器の行を、シートの順に作り、最後に雛形の行を置く', () => {
    expect(attackLinesOf(paletteOf(WEAPONS)).map((line) => /≪(.+?)≫/.exec(line)?.[1] ?? line)).toEqual([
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

  it.each([
    ['命中が空なら、命中判定の行を作らない', weapon({ name: 'a', damage: '5' }), ['C({武器/a/ダメージ}) ≪a≫ダメージ']],
    [
      'ダメージが空なら、ダメージの行を作らない',
      weapon({ name: 'a', accuracy: '7' }),
      ['({攻撃力}{重傷}+0)R>={武器/a/命中}[,{ファンブル率},13] ≪a≫命中判定'],
    ],
    [
      '命中とダメージは、前後の空白（全角の空白も）を除いて空なら、空とみなす',
      weapon({ name: 'a', accuracy: ' ', damage: '　' }),
      [],
    ],
    [
      '必殺値がなければ、命中判定の行は 1 つで、必殺値は 13',
      weapon({ name: 'a', accuracy: '7', damage: '5' }),
      ['({攻撃力}{重傷}+0)R>={武器/a/命中}[,{ファンブル率},13] ≪a≫命中判定', 'C({武器/a/ダメージ}) ≪a≫ダメージ'],
    ],
    [
      '必殺値があれば、必殺値で振る行と、必殺で止める行を作る',
      weapon({ name: 'a', accuracy: '7', damage: '5', critical: 10 }),
      [
        '({攻撃力}{重傷}+0)R>={武器/a/命中}[,{ファンブル率},{武器/a/必殺}] ≪a≫命中判定',
        '({攻撃力}{重傷}+0)R>={武器/a/命中}[,{ファンブル率},{武器/a/必殺}S] ≪a≫命中判定必殺で止める',
        'C({武器/a/ダメージ}) ≪a≫ダメージ',
      ],
    ],
    ['必殺値があっても、命中が空なら、命中判定の行を作らない', weapon({ name: 'a', critical: 10 }), []],
    [
      '名前は武器の行の名前（改行を空白にし、全角の英数字を半角にする）で、参照と ≪≫ に書く',
      weapon({ name: 'ＡＫ\n47', accuracy: '7' }),
      ['({攻撃力}{重傷}+0)R>={武器/AK 47/命中}[,{ファンブル率},13] ≪AK 47≫命中判定'],
    ],
    [
      '名前の中の / は、参照では逃がし、≪≫ にはそのまま書く',
      weapon({ name: 'a/b', accuracy: '7' }),
      ['({攻撃力}{重傷}+0)R>={武器/a\\/b/命中}[,{ファンブル率},13] ≪a/b≫命中判定'],
    ],
    [
      '《》は直さない',
      weapon({ name: '《銃》', accuracy: '7' }),
      ['({攻撃力}{重傷}+0)R>={武器/《銃》/命中}[,{ファンブル率},13] ≪《銃》≫命中判定'],
    ],
  ])('%s', (_case, item, expected) => {
    expect(attackLinesOf(paletteOf([item]))).toEqual([...expected, ...ATTACK_TEMPLATE]);
  });

  it('値の違う同じ名前の武器は、2 つ目から番号を付けた行の名前で、表のセルを読む', () => {
    const weapons = [weapon({ name: 'トカレフ', accuracy: '7' }), weapon({ name: 'トカレフ', damage: '5' })];
    expect(attackLinesOf(paletteOf(weapons))).toEqual([
      '({攻撃力}{重傷}+0)R>={武器/トカレフ/命中}[,{ファンブル率},13] ≪トカレフ≫命中判定',
      'C({武器/トカレフ(2)/ダメージ}) ≪トカレフ(2)≫ダメージ',
      ...ATTACK_TEMPLATE,
    ]);
  });

  it('名称と値の同じ武器は、置き場所が違っても、攻撃の行を 1 組だけ作る', () => {
    const values = { name: 'トカレフ', accuracy: '7', damage: '+5', range: '射撃' };
    const weapons = [weapon(values), weapon({ ...values, place: 'hideout' })];
    expect(attackLinesOf(paletteOf(weapons))).toEqual([
      '({攻撃力}{重傷}+0)R>={武器/トカレフ/命中}[,{ファンブル率},13] ≪トカレフ≫命中判定（射撃）',
      'C({武器/トカレフ/ダメージ}) ≪トカレフ≫ダメージ',
      ...ATTACK_TEMPLATE,
    ]);
  });

  it.each([
    ['射撃', '', '（射撃）'],
    ['', '暗器', '（暗器）'],
    ['射撃', '暗器', '（射撃・暗器）'],
    ['', '', ''],
    ['  ', '　', ''],
    [' 射撃 ', ' 爆発3, マヒ2 ', '（射撃・爆発3, マヒ2）'],
    ['射撃', '爆発3 マヒ2', '（射撃・爆発3 マヒ2）'],
    ['射撃', '爆発3\nマヒ2', '（射撃・爆発3 マヒ2）'],
  ])(
    '射程 %j と特殊機能 %j なら、命中判定の行の名前の後ろは %j（空のほうを省き、改行を空白にし、中の区切りは書かれたまま）',
    (range, notes, expected) => {
      expect(attackLinesOf(paletteOf([weapon({ name: 'a', accuracy: '7', range, notes })]))[0]).toBe(
        `({攻撃力}{重傷}+0)R>={武器/a/命中}[,{ファンブル率},13] ≪a≫命中判定${expected}`
      );
    }
  );
});
