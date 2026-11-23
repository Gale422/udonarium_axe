// 専用の取り込みの振り分けの単体テスト。
// 貼られたデータを、専用の取り込みに順に渡し、見分けた取り込みの中間の形を返す処理を確かめる。
import { DEDICATED_IMPORTS, parseDedicatedImport } from '@axe/domain/character/import/system-profiles/dedicated-import';
import { satasupeSheet } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { baseCharasheet } from '@axe/testing/charasheet-ar2e/charasheet-ar2e-fixtures';
import { kamigakariCharasheet } from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';
import { withValues } from '@axe/testing/sheet-import/sheet-changes';
import { baseSheet } from '@axe/testing/ytsheet-ar2e/ytsheet-ar2e-fixtures';

describe('専用の取り込みの振り分け（仕様書「取り込みの対象」）', () => {
  /**
   * 専用の取り込みごとの、架空のシートと、できる中間の形の取り込み元の形式とダイスボット（専用の取り込み 1 つにつき 1 つ。
   * キャラクター保管所のゲームごとの見分けは、キャラクター保管所の専用の取り込みの見分けのテストで確かめる）
   */
  const DEDICATED = [
    ['キャラクター保管所のゲーム（アリアンロッド2E）', baseCharasheet, 'charasheet', 'Arianrhod'],
    ['キャラクターシート倉庫のサタスペ', () => satasupeSheet(), 'appspot', 'Satasupe'],
    ['ゆとシートのアリアンロッド2E', baseSheet, 'ytsheet', 'Arianrhod'],
  ] as const;

  it.each(DEDICATED)(
    '%s のシートは、その専用の取り込みで、形式 %s・ダイスボット %s の中間の形にする',
    (_, sheet, format, dicebot) => {
      const imported = parseDedicatedImport(sheet());
      expect([imported?.sourceFormat, imported?.dicebot]).toEqual([format, dicebot]);
    }
  );

  it('専用の取り込みの全部を確かめる（どの専用の取り込みも、上のシートのちょうど 1 つを見分ける）', () => {
    expect(DEDICATED.length).toBe(DEDICATED_IMPORTS.length);
    for (const build of DEDICATED_IMPORTS) {
      expect(DEDICATED.filter(([, sheet]) => build(sheet()) !== null)).toHaveLength(1);
    }
  });

  it.each([
    ['キャラクター保管所のほかのシステムのシート', kamigakariCharasheet(withValues({ game: 'dx3' }))],
    ['中身のないデータ', {}],
    ['配列', []],
    ['null', null],
    ['文字', '架空のシート'],
  ])('%sは、どれも見分けず、なしを返す', (_, data) => {
    expect(parseDedicatedImport(data)).toBeNull();
  });
});
