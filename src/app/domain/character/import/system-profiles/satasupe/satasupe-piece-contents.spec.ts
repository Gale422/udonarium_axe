// サタスペのコマの中身の組み立ての単体テスト。
// ダイスボットと、ゲームデータの作り方が作った順のゲームデータと、サタスペのパレットの見出しの並びの設定の順に
// 並べたパレットの見出しを、コマの中身にすることを確かめる。
import { satasupePieceContentsOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-piece-contents';
import { SATASUPE_PALETTE_ORDER } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-piece-order';
import { satasupeGameDataOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-sheet-layout';
import { satasupeCharacterOf, satasupeSheet } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { describePaletteOrder } from '@axe/testing/sheet-import/palette-order-cases';
import { withValueAt } from '@axe/testing/sheet-import/sheet-changes';

describe('チャットパレット（サタスペの仕様書「チャットパレット」）', () => {
  // サタスペはどのキャラクターにも全部の見出しを作る。武器がなくても攻撃の見出しは雛形の行を持つ
  describePaletteOrder({
    game: 'サタスペ',
    order: SATASUPE_PALETTE_ORDER,
    contentsOf: satasupePieceContentsOf,
    fullCharacter: () => satasupeCharacterOf(satasupeSheet()),
    sparseCharacter: () => satasupeCharacterOf(satasupeSheet(withValueAt('weapons', []))),
    absentBlocks: [],
  });

  it('設定の初めの見出しの並びは、仕様書の順', () => {
    expect(SATASUPE_PALETTE_ORDER).toEqual({
      paletteBlocks: [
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
      ],
      paletteGroups: {},
    });
  });
});

describe('基本の項目（サタスペの仕様書「基本の項目」）', () => {
  it('ダイスボットはサタスペ（Satasupe）', () => {
    expect(satasupePieceContentsOf(satasupeCharacterOf(satasupeSheet())).dicebot).toBe('Satasupe');
  });
});

describe('キャラクターシートのゲームデータ（サタスペの仕様書「キャラクターシートのゲームデータ」）', () => {
  it('ゲームデータは、ゲームデータの作り方が作った仕様書の順のまま（並びの設定で並べ替えない）', () => {
    const character = satasupeCharacterOf(satasupeSheet());
    const { gameData } = satasupePieceContentsOf(character);
    expect(gameData.map((section) => section.name)).toEqual([
      'リソース',
      '能力値',
      '装備品',
      '乗物',
      'アジト',
      '武器',
      'カルマ',
      '状態',
      'プロフィール',
    ]);
    expect(gameData).toEqual(satasupeGameDataOf(character));
  });
});
