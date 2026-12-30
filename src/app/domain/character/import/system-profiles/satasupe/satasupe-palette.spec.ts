/** サタスペのチャットパレットの作り方のテスト */
import { paletteTextOf } from '@axe/domain/character/import/palette-headings';
import { textField } from '@axe/domain/character/import/sheet-import-piece-field';
import { satasupeGameDataOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-game-data';
import { satasupePaletteHeadingsOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-palette';
import { satasupeCharacter } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { withValueAt } from '@axe/testing/sheet-import/sheet-changes';

/** 仕様書の「攻撃の見出し」の例の 2 つの武器を持つコマのパレット */
const EXPECTED_PALETTE = `◆判定
({犯罪}{重傷}+0)R>=5[,{ファンブル率},13] 犯罪判定
({生活}{重傷}+0)R>=5[,{ファンブル率},13] 生活判定
({恋愛}{重傷}+0)R>=5[,{ファンブル率},13] 恋愛判定
({教養}{重傷}+0)R>=5[,{ファンブル率},13] 教養判定
({戦闘}{重傷}+0)R>=5[,{ファンブル率},13] 戦闘判定
({肉体}{重傷}+0)R>=5[,{ファンブル率},13] 肉体判定
({精神}{重傷}+0)R>=5[,{ファンブル率},13] 精神判定
(0{重傷}+0)R>=5[,{ファンブル率},13] 判定
SR{性業値} 性業値判定

◆リソース操作
:肉体点-LZ 肉体点を減らす
:精神点-LZ 精神点を減らす
:サイフ-1LZ 買い物（値段{サイフ}以下）
:精神点+({快適度}-0)LZ:肉体点+(1-{肉体重傷})LZ 睡眠（2ターン）
:精神点+1LZ 食事
:精神点-1D6LZ ファンブルからの逆転
({肉体}{重傷}+0)R>=7[1,{ファンブル率},13] 肉体判定（お酒のバッドトリップ）
NPCT :精神点+1LZ お酒（好みの変化も行う）

◆攻撃
({攻撃力}{重傷}+0)R>={武器/試しの刀/命中}[,{ファンブル率},13] ≪試しの刀≫命中判定（格闘）
C({武器/試しの刀/ダメージ}) ≪試しの刀≫ダメージ
({攻撃力}{重傷}+0)R>={武器/試しの銃/命中}[,{ファンブル率},{武器/試しの銃/必殺}] ≪試しの銃≫命中判定（射撃・必殺12）
({攻撃力}{重傷}+0)R>={武器/試しの銃/命中}[,{ファンブル率},{武器/試しの銃/必殺}S] ≪試しの銃≫命中判定（射撃・必殺12）必殺で止める
C({武器/試しの銃/ダメージ}) ≪試しの銃≫ダメージ
({攻撃力}{重傷}+0)R>=5[,{ファンブル率},13] 命中判定
C(+0) ダメージ

◆計画フェイズ：情報判定
TAGT タグ決定表

◆計画フェイズ：イベント表
CrimeIET 犯罪表
LifeIET 生活表
LoveIET 恋愛表
CultureIET 教養表
CombatIET 戦闘表

◆計画フェイズ：ハプニング表
CrimeIHT 犯罪表
LifeIHT 生活表
LoveIHT 恋愛表
CultureIHT 教養表
CombatIHT 戦闘表

◆計画フェイズ：ロマンス
RomanceFT ロマンスファンブル表

◆実行フェイズ：血戦
FumbleT 命中判定ファンブル表
FatalT 致命傷表

◆実行フェイズ：ケチャップ
AccidentT アクシデント表
GeneralAT 汎用アクシデント表

◆宝物表
GetgT ガラクタ
GetzT 実用品
GetnT 値打ち物
GetkT 奇天烈

◆アフタープレイ
AfterT その後表

◆その他
KusaiMT 臭い飯表
EnterT 登場表
BudTT バッドトリップ表
GETSST 「サタスペ」のベースとアクセサリ
NPCT NPCの年齢と好み

◆変数
//重傷=-{肉体重傷}-{精神重傷}`;

describe('チャットパレット（サタスペの仕様書「チャットパレット」「判定の見出し」「リソース操作の見出し」「攻撃の見出し」「表の見出し」「変数の見出し」）', () => {
  it('仕様書の例の 2 つの武器を持つコマのパレットは、仕様書の見出しと行のとおり', () => {
    const character = satasupeCharacter(
      withValueAt('weapons', [
        { name: '試しの刀', aim: '7', damage: '破壊力+1', range: '格闘', notes: null },
        { name: '試しの銃', aim: '8', damage: '5', range: '射撃', notes: '必殺12' },
      ])
    );
    expect(paletteTextOf(satasupePaletteHeadingsOf(satasupeGameDataOf(character)))).toBe(EXPECTED_PALETTE);
  });
});

describe('武器の行（サタスペの仕様書「命中判定の行」「ダメージの行」）', () => {
  const HIT = '({攻撃力}{重傷}+0)R>={武器/銃/命中}[,{ファンブル率},13] ≪銃≫命中判定';

  it.each([
    [['7', '', '', '', ''], [HIT]],
    [['7', '', '射撃', '', ''], [`${HIT}（射撃）`]],
    [['7', '', '', '', '必殺12'], [`${HIT}（必殺12）`]],
    [['7', '', '射\n撃', '', '暗器\r\n両手'], [`${HIT}（射 撃・暗器 両手）`]],
    [
      ['7', '', '', '12', ''],
      [
        '({攻撃力}{重傷}+0)R>={武器/銃/命中}[,{ファンブル率},{武器/銃/必殺}] ≪銃≫命中判定',
        '({攻撃力}{重傷}+0)R>={武器/銃/命中}[,{ファンブル率},{武器/銃/必殺}S] ≪銃≫命中判定必殺で止める',
      ],
    ],
    [['', '+5', '射撃', '12', '必殺12'], ['C({武器/銃/ダメージ}) ≪銃≫ダメージ']],
    [['', '', '射撃', '12', '必殺12'], []],
  ])('命中・ダメージ・射程・必殺・特殊機能が %j の武器の行は %j', (values, lines) => {
    const fields = ['命中', 'ダメージ', '射程', '必殺', '特殊機能'].map((name, index) =>
      textField(name, values[index])
    );
    const headings = satasupePaletteHeadingsOf([{ name: '武器', groups: [{ name: '銃', fields }] }]);
    const attack = headings.find((heading) => heading.name === '攻撃');
    expect(attack?.lines.slice(0, -2)).toEqual(lines);
  });
});
