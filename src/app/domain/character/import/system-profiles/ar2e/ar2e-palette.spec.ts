// パレットの案の単体テスト。
// スキルの置き場と攻撃の組み合わせから作った、チャットパレットの見出しのかたまりを確かめる。
import { PaletteBlock, paletteTextOf } from '@axe/domain/character/import/imported-palette-blocks';
import {
  AR2E_SKILL_BLOCK_HEADING,
  ar2ePaletteBlocksOf,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-palette';
import { planAttacks } from '@axe/domain/character/import/system-profiles/ar2e/attack-plan';
import { placeSkills } from '@axe/domain/character/import/system-profiles/ar2e/reference-names';
import { paletteCommandGroups } from '@axe/domain/chat/palette-rows';
import { blockTextsOf } from '@axe/testing/sheet-import/palette-block-texts';
import { SheetChange } from '@axe/testing/sheet-import/sheet-changes';
import {
  ar2eCharacterOf,
  DAGGER,
  EMPTY_HAND,
  sheetWith,
  SHIELD,
  SWORD,
  withHandedness,
  withHands,
  withSkills,
} from '@axe/testing/ytsheet-ar2e/ytsheet-ar2e-fixtures';

/**
 * 架空のシートを変え、チャットパレットの見出しのかたまりを作る。
 *
 * @param changes 架空のシートを変える道具（かける順）
 * @returns 見出しのかたまり（作った順）
 */
const blocksOf = (...changes: SheetChange[]): PaletteBlock[] => {
  const character = ar2eCharacterOf(sheetWith(...changes));
  return ar2ePaletteBlocksOf(placeSkills(character.skills), planAttacks(character.hands, character.handedness));
};

/**
 * 架空のシートを変え、チャットパレットの見出しのかたまりを、作った順に並べて文にする。
 *
 * @param changes 架空のシートを変える道具（かける順）
 * @returns チャットパレットの文
 */
const paletteOf = (...changes: SheetChange[]): string => paletteTextOf(blocksOf(...changes));

/**
 * パレットから、見出しの下の送れる行を取り出す。見出しと空行は、アプリのパレットの欄と同じ見分け方（`paletteCommandGroups`）で分ける。
 *
 * @param palette パレットの文
 * @param heading 見出し
 * @returns 見出しの下の送れる行。見出しがなければ空
 */
const blockOf = (palette: string, heading: string): string[] =>
  paletteCommandGroups(palette.split('\n')).find((group) => group.heading === heading)?.lines ?? [];

/** 架空のキャラクターのパレットの、あるべき形 */
const BASE_PALETTE = `//--- 判定
{筋力判定ダイス}D6+{筋力判定}>=? 【筋力】判定
{器用判定ダイス}D6+{器用判定}>=? 【器用】判定
{敏捷判定ダイス}D6+{敏捷判定}>=? 【敏捷】判定
{知力判定ダイス}D6+{知力判定}>=? 【知力】判定
{感知判定ダイス}D6+{感知判定}>=? 【感知】判定
{精神判定ダイス}D6+{精神判定}>=? 【精神】判定
{幸運判定ダイス}D6+{幸運判定}>=? 【幸運】判定
{トラップ探知ダイス}D6+{トラップ探知}>=? トラップ探知判定
{トラップ解除ダイス}D6+{トラップ解除}>=? トラップ解除判定
{危険感知ダイス}D6+{危険感知}>=? 危険感知判定
{エネミー識別ダイス}D6+{エネミー識別}>=? エネミー識別判定
{アイテム鑑定ダイス}D6+{アイテム鑑定}>=? アイテム鑑定判定
{魔術判定ダイス}D6+{魔術判定}>=? 魔術判定
{呪歌判定ダイス}D6+{呪歌判定}>=? 呪歌判定
{錬金術判定ダイス}D6+{錬金術判定}>=? 錬金術判定

//--- 判定（目標値）
{筋力判定ダイス}D6+{筋力判定}>={目標値} 【筋力】判定
{器用判定ダイス}D6+{器用判定}>={目標値} 【器用】判定
{敏捷判定ダイス}D6+{敏捷判定}>={目標値} 【敏捷】判定
{知力判定ダイス}D6+{知力判定}>={目標値} 【知力】判定
{感知判定ダイス}D6+{感知判定}>={目標値} 【感知】判定
{精神判定ダイス}D6+{精神判定}>={目標値} 【精神】判定
{幸運判定ダイス}D6+{幸運判定}>={目標値} 【幸運】判定
{トラップ探知ダイス}D6+{トラップ探知}>={目標値} トラップ探知判定
{トラップ解除ダイス}D6+{トラップ解除}>={目標値} トラップ解除判定
{危険感知ダイス}D6+{危険感知}>={目標値} 危険感知判定
{エネミー識別ダイス}D6+{エネミー識別}>={目標値} エネミー識別判定
{アイテム鑑定ダイス}D6+{アイテム鑑定}>={目標値} アイテム鑑定判定
{魔術判定ダイス}D6+{魔術判定}>={目標値} 魔術判定
{呪歌判定ダイス}D6+{呪歌判定}>={目標値} 呪歌判定
{錬金術判定ダイス}D6+{錬金術判定}>={目標値} 錬金術判定

//--- 受動判定
{回避ダイス}D6+{回避}>=? 回避判定
:HP-(-{物理防御力})LZ 物理ダメージ適用
:HP-(-{魔法防御力})LZ 魔法ダメージ適用
:HP-LZ 貫通ダメージ適用

//--- 受動判定（目標値）
{回避ダイス}D6+{回避}>={目標値} 回避判定
:HP-({目標値}-{物理防御力})LZ 物理ダメージ適用
:HP-({目標値}-{魔法防御力})LZ 魔法ダメージ適用
:HP-{目標値}LZ 貫通ダメージ適用

//--- 能動判定
{命中ダイス}D6+{右手命中}>? 命中判定≪試しの剣≫(右手)
{命中ダイス}D6+{左手命中}>? 命中判定≪試しの短剣≫(左手)
{攻撃ダイス}D6+{右手攻撃力} ダメージ≪試しの剣≫(右手)
{攻撃ダイス}D6+{左手攻撃力} ダメージ≪試しの短剣≫(左手)

//--- _/_/_/_/_/スキル_/_/_/_/_/
//--- 【パッシブ】
{スキル/パッシブ/トレーニング:筋力}

//--- 【セットアップ】
{スキル/セットアップ/テストブースト}
≪テストブースト≫ :MP-5LZ

//--- 【メジャー】
{スキル/メジャー/テストヒール}
{魔術判定ダイス}D6+{魔術判定}>=? ≪テストヒール≫ :MP-4LZ
{スキル/メジャー/テストスラッシュ}
{命中ダイス}D6+{右手命中}>? ≪テストスラッシュ≫(右手) :MP-3LZ
{命中ダイス}D6+{左手命中}>? ≪テストスラッシュ≫(左手) :MP-3LZ

//--- 【DRの直後】
{スキル/DRの直後/テストガード}

//--- 【アイテム】
{スキル/アイテム/テストアイテム}

//--- リソース操作
:フェイト-1LZ フェイト使用
:HP={リソース/基本/HP^}LZ HP全回復
:MP={リソース/基本/MP^}LZ MP全回復
:HP+2D6LZ HPポーション
:MP+2D6LZ MPポーション

//--- バフ操作
&!バフ名/項目/+/量/R数 値を動かすバフ
&バフ名/効果/R数 覚え書きのバフ
&バフ名- バフを外す
&*デバフ- バッドステータスをすべて外す
&*- バフとバッドステータスをすべて外す

t&!バフ名/項目/+/量/R数 対象に値を動かすバフ
t&バフ名/効果/R数 対象に覚え書きのバフ
t&バフ名- 対象のバフを外す

&放心//1/ラウンド終了/デバフ 放心（クリンナップで回復）
&逆上//1/ラウンド終了/デバフ 逆上（クリンナップで回復）
&ノックバック//1/ラウンド終了/デバフ ノックバック（クリンナップで回復）
&スタン//1/手番開始/デバフ スタン（行動の権利を得たときに回復）
&恐怖//1/手番終了/デバフ 恐怖（メインプロセス終了時に回復）
&縛鎖//none/デバフ 縛鎖
&スリップ//none/デバフ スリップ
&威圧//none/デバフ 威圧
&狂戦士化//none/デバフ 狂戦士化
&!毒/:HP/+/0~-(n*5)/none/発生:ラウンド終了/デバフ 毒(n)（クリンナップ時にHPロス）
&!衰弱/:HP/+/0~-(n*5)/none/発生:手番終了/デバフ 衰弱(n)（メジャーの行為判定終了時にHPロス）

&縛鎖- 縛鎖の回復（セットアップ終了時）
&スリップ- スリップの回復（ムーブを使ったとき）
&威圧- 威圧の回復（マイナーを使ったとき）
&狂戦士化- 狂戦士化の回復（マイナーを使ったとき）
&毒- 毒の回復
&衰弱- 衰弱の回復`;

describe('取り込んだコマのチャットパレット（仕様書「取り込んだコマのチャットパレット」「アリアンロッド2E のコマのチャットパレット」「アリアンロッド2E の判定の見出しのかたまり」「アリアンロッド2E の受動判定の見出しのかたまり」「アリアンロッド2E のリソース操作の見出しのかたまり」「アリアンロッド2E のバフ操作の見出しのかたまり」「アリアンロッド2E のバッドステータスの行」「アリアンロッド2E のパレットのスキルの見出しのかたまり」「アリアンロッド2E のスキルの説明の行」）', () => {
  it('架空のキャラクターのパレットは、仕様書のとおりの見出しのかたまりと行（かたまりの並びは比べない）', () => {
    const blocks = blocksOf();
    const headings = blocks.map((block) => block.heading);
    expect(blockTextsOf(paletteTextOf(blocks), headings)).toEqual(blockTextsOf(BASE_PALETTE, headings));
  });

  it('スキルが 1 つもなければ、スキルの見出しのかたまりを作らない', () => {
    expect(blocksOf(withSkills()).map((block) => block.heading)).not.toContain(AR2E_SKILL_BLOCK_HEADING);
    expect(paletteOf(withSkills())).not.toContain('スキル');
  });
});

describe('アリアンロッド2E の能動判定の見出しのかたまり（仕様書「アリアンロッド2E の能動判定の見出しのかたまり」「能動判定の行の並べ方と振り方」「アリアンロッド2E の能動判定の手の組み合わせ」）', () => {
  it('合計しないで、右手に武器、左手に盾: 右手の行だけ', () => {
    expect(blockOf(paletteOf(withHandedness('1'), withHands(SWORD, SHIELD)), '能動判定')).toEqual([
      '{命中ダイス}D6+{右手命中}>? 命中判定≪ロングソード≫(右手)',
      '{攻撃ダイス}D6+{右手攻撃力} ダメージ≪ロングソード≫(右手)',
    ]);
  });

  it('合計しないで、武器がない: 合計の 1 組（武器名なし）', () => {
    expect(blockOf(paletteOf(withHandedness(null), withHands(EMPTY_HAND, SHIELD)), '能動判定')).toEqual([
      '{命中ダイス}D6+{命中}>? 命中判定',
      '{攻撃ダイス}D6+{攻撃力} ダメージ',
    ]);
  });

  it('両手を合計: 合計の 1 組。武器名は、武器を持つ手の名前を右手、左手の順に', () => {
    expect(blockOf(paletteOf(withHandedness('2'), withHands(SWORD, DAGGER)), '能動判定')).toEqual([
      '{命中ダイス}D6+{命中}>? 命中判定≪ロングソード≫≪ダガー≫',
      '{攻撃ダイス}D6+{攻撃力} ダメージ≪ロングソード≫≪ダガー≫',
    ]);
  });

  it('命中のみ合計: 命中判定は合計、ダメージは右手と左手', () => {
    expect(blockOf(paletteOf(withHandedness('3'), withHands(SWORD, SHIELD)), '能動判定')).toEqual([
      '{命中ダイス}D6+{命中}>? 命中判定≪ロングソード≫',
      '{攻撃ダイス}D6+{右手攻撃力} ダメージ≪ロングソード≫(右手)',
      '{攻撃ダイス}D6+{左手攻撃力} ダメージ(左手)',
    ]);
  });

  it('全部表示: 右手、左手、合計', () => {
    expect(blockOf(paletteOf(withHandedness('4'), withHands(SWORD, SHIELD)), '能動判定')).toEqual([
      '{命中ダイス}D6+{右手命中}>? 命中判定≪ロングソード≫(右手)',
      '{命中ダイス}D6+{左手命中}>? 命中判定(左手)',
      '{命中ダイス}D6+{命中}>? 命中判定≪ロングソード≫',
      '{攻撃ダイス}D6+{右手攻撃力} ダメージ≪ロングソード≫(右手)',
      '{攻撃ダイス}D6+{左手攻撃力} ダメージ(左手)',
      '{攻撃ダイス}D6+{攻撃力} ダメージ≪ロングソード≫',
    ]);
  });
});

describe('アリアンロッド2E のスキルの使う行（仕様書「アリアンロッド2E のスキルの使う行」「アリアンロッド2E の判定が判定の選択肢のスキルの使う行」「アリアンロッド2E の判定が命中判定のスキルの使う行」）', () => {
  /**
   * 架空のシートのパレットの「【メジャー】」の見出しの下から、スキルの説明の行を除いた行（使う行）を取り出す。
   *
   * @param changes 架空のシートを変える道具（かける順）
   * @returns メジャーのスキルの使う行
   */
  const skillLines = (...changes: SheetChange[]) =>
    blockOf(paletteOf(...changes), '【メジャー】').filter((line) => !line.startsWith('{スキル/'));

  it('判定が命中判定なら、能動判定の命中判定の行と同じ数だけ、手を付けて作る（武器名は付けない）', () => {
    expect(
      skillLines(
        withHandedness('1'),
        withHands(SWORD, DAGGER),
        withSkills({ Name: 'バッシュ', Timing: 'メジャー', Roll: '命中判定', Cost: '3' })
      )
    ).toEqual([
      '{命中ダイス}D6+{右手命中}>? ≪バッシュ≫(右手) :MP-3LZ',
      '{命中ダイス}D6+{左手命中}>? ≪バッシュ≫(左手) :MP-3LZ',
    ]);
  });

  it('判定が能力値なら能力値判定、回避判定なら回避の振り方', () => {
    expect(
      skillLines(
        withSkills(
          { Name: '力技', Timing: 'メジャー', Roll: '筋力' },
          { Name: '見切り', Timing: 'メジャー', Roll: '回避判定', Cost: '2' }
        )
      )
    ).toEqual(['{筋力判定ダイス}D6+{筋力判定}>=? ≪力技≫', '{回避ダイス}D6+{回避}>=? ≪見切り≫ :MP-2LZ']);
  });

  it('判定が選択肢でなく、コストもないスキルは、使う行を作らない', () => {
    expect(
      skillLines(
        withSkills(
          { Name: '自動', Timing: 'メジャー', Roll: '自動成功' },
          { Name: '対決', Timing: 'メジャー', Roll: '【知力】' },
          { Name: '線', Timing: 'メジャー', Cost: '-' }
        )
      )
    ).toEqual([]);
  });

  it('タイミングに関わらず、判定の行を作る', () => {
    const palette = paletteOf(withSkills({ Name: 'リカバー', Timing: 'リアクション', Roll: '魔術判定', Cost: '2' }));
    expect(blockOf(palette, '【リアクション】')).toEqual([
      '{スキル/リアクション/リカバー}',
      '{魔術判定ダイス}D6+{魔術判定}>=? ≪リカバー≫ :MP-2LZ',
    ]);
  });

  it('スキル名の改行は直さない。行は割れる（仕様書「アックスに載せる文字」）', () => {
    const palette = paletteOf(withSkills({ Name: 'アタック&lt;br&gt;ブレイク', Timing: 'メジャー', Cost: '1' }));
    expect(blockOf(palette, '【メジャー】')).toEqual([
      '{スキル/メジャー/アタック',
      'ブレイク}',
      '≪アタック',
      'ブレイク≫ :MP-1LZ',
    ]);
  });

  it('スキル名の中の / と \\ は、説明の行の参照で逃がす。使う行のスキル名は書かれたまま', () => {
    const palette = paletteOf(withSkills({ Name: 'アタック/ブレイク\\改：弐', Timing: 'メジャー', Cost: '1' }));
    expect(blockOf(palette, '【メジャー】')).toEqual([
      '{スキル/メジャー/アタック\\/ブレイク\\\\改:弐}',
      '≪アタック/ブレイク\\改：弐≫ :MP-1LZ',
    ]);
  });
});
