/*
 * 画面の取り込みが呼ぶ入口から、サイトごとのアリアンロッド2E の取り込みにつながることの確かめ。
 * 入口に貼ったデータとアドレスで、取り込みの動きのテストと同じ流れで作るコマと、同じコマができるかを見る。
 */
import { TestBed } from '@angular/core/testing';
import { GameCharacter } from '@axe/domain/character/game-character';
import { baseCharasheet } from '@axe/testing/charasheet-ar2e/charasheet-ar2e-fixtures';
import { importSheetPiece, pieceContentsOf } from '@axe/testing/sheet-import/imported-piece';
import { charasheetPastes, importFromScreen, ScreenPaste } from '@axe/testing/sheet-import/screen-import';
import { SheetData } from '@axe/testing/sheet-import/sheet-changes';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';
import { baseSheet } from '@axe/testing/ytsheet-ar2e/ytsheet-ar2e-fixtures';

/** サイトごとの、貼るものと、そのとき取ってくるデータのアドレス */
interface Ar2eImportSite {
  /** 仕様書の、そのサイトの取り込みの対象の見出し */
  readonly heading: string;
  /** 架空のシートの土台 */
  readonly base: () => SheetData;
  /** 貼るものの説明、貼る文字、取ってくるデータのアドレス */
  readonly pastes: readonly ScreenPaste[];
}

const SITES: readonly Ar2eImportSite[] = [
  {
    heading: 'ゆとシートの取り込みの対象',
    base: baseSheet,
    pastes: [
      ['シートのデータ', JSON.stringify(baseSheet()), []],
      // 架空のシートの、1 人分の画面のアドレスの形。データのアドレスは、画面のアドレスに `mode=json` を付けた形
      [
        'シートのアドレス',
        'https://yutorize.work/ytsheet/ar2e/?id=test0001',
        ['https://yutorize.work/ytsheet/ar2e/?id=test0001&mode=json'],
      ],
    ],
  },
  {
    heading: 'キャラクター保管所のアリアンロッド2E の取り込みの対象',
    base: baseCharasheet,
    pastes: charasheetPastes(baseCharasheet()),
  },
];

describe.each(SITES)('取り込みの対象（仕様書「$heading」）', (site) => {
  const made: GameCharacter[] = [];

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
  });

  afterEach(() => {
    for (const character of made.splice(0)) character.destroy();
  });

  /**
   * 架空のシートの土台からコマを作り、後で片付けるコマに入れる
   * @returns 作ったコマ
   */
  function expectedPiece(): GameCharacter {
    const piece = importSheetPiece(site.base());
    made.push(piece);
    return piece;
  }

  it.each(site.pastes)(
    '貼られた%sから、アリアンロッド2E の取り込みでコマを作る。取ってくるのは、データのアドレスだけ',
    async (_, pasted, dataUrls) => {
      const { piece, fetchedUrls } = await importFromScreen(pasted, dataUrls, site.base());
      made.push(piece);

      expect(fetchedUrls).toEqual(dataUrls);
      expect(piece.chatPalette?.dicebot).toBe('Arianrhod');
      expect(pieceContentsOf(piece)).toEqual(pieceContentsOf(expectedPiece()));
    }
  );
});
