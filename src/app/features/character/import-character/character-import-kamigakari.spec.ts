/*
 * 画面の取り込みが呼ぶ入口から、キャラクター保管所の神我狩の取り込みにつながることの確かめ。
 * 入口に貼ったデータとアドレスで、取り込みの動きのテストと同じ流れで作るコマと、同じコマができるかを見る。
 */
import { TestBed } from '@angular/core/testing';
import { GameCharacter } from '@axe/domain/character/game-character';
import { baseKamigakariCharasheet } from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';
import { importSheetPiece, pieceContentsOf } from '@axe/testing/sheet-import/imported-piece';
import { charasheetPastes, importFromScreen } from '@axe/testing/sheet-import/screen-import';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';

describe('神我狩の取り込みの対象（仕様書「神我狩の取り込みの対象」）', () => {
  const made: GameCharacter[] = [];

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
  });

  afterEach(() => {
    for (const character of made.splice(0)) character.destroy();
  });

  it.each(charasheetPastes(baseKamigakariCharasheet()))(
    '貼られた%sから、神我狩の取り込みでコマを作る。取ってくるのは、データのアドレスだけ',
    async (_, pasted, dataUrls) => {
      const { piece, fetchedUrls } = await importFromScreen(pasted, dataUrls, baseKamigakariCharasheet());
      made.push(piece);
      const expected = importSheetPiece(baseKamigakariCharasheet());
      made.push(expected);

      expect(fetchedUrls).toEqual(dataUrls);
      expect(piece.chatPalette?.dicebot).toBe('Kamigakari');
      expect(pieceContentsOf(piece)).toEqual(pieceContentsOf(expected));
    }
  );
});
