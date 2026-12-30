/** シートを取り込んでコマを作る、テストの補助 */
import { TestBed } from '@angular/core/testing';
import { CharacterImportService } from '@axe/application/character/character-import.service';
import { GameCharacter } from '@axe/domain/character/game-character';
import { parseImportedCharacterJson } from '@axe/domain/character/import/character-import-format';
import { pieceContentsOf, pieceOf } from '@axe/testing/sheet-import/imported-piece';
import { SheetData } from '@axe/testing/sheet-import/sheet-changes';
import { onTestFinished, vi } from 'vitest';

/**
 * シートのデータを取り込んで、コマを作る。コマは、テストが終わると片付く。
 * @param sheet シートのデータ
 * @param fetchedUrl データを取ってきたアドレス
 * @returns コマ
 * @throws {Error} 取り込めないデータのとき
 */
export function importSheetPiece(sheet: SheetData, fetchedUrl?: string): GameCharacter {
  const imported = parseImportedCharacterJson(sheet, undefined, fetchedUrl);
  if (!imported) throw new Error('取り込めなかった');
  return pieceOf(imported);
}

/**
 * 通信をせずに、`fetch` がシートのデータを返すようにする。
 * @param sheet シートのデータ
 * @returns 取りに行ったアドレスが、後から入る配列
 */
function answerFetchWith(sheet: SheetData): string[] {
  const urls: string[] = [];
  const fetched = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    urls.push(String(url));
    return { ok: true, status: 200, text: async () => JSON.stringify(sheet) } as Response;
  });
  onTestFinished(() => fetched.mockRestore());
  return urls;
}

/**
 * シートのデータとアドレスを、取り込みの画面が呼ぶ入口に貼ると、直接取り込んだのと同じコマができるかを確かめる。
 * @param site サイトの名前
 * @param base 架空のシートのデータを作る関数
 * @param sheetUrl 貼るシートのアドレス
 * @param dataUrl シートのアドレスを貼った時に、データを取りに行くアドレス
 * @param answerWith 通信をせずにシートのデータを返すようにし、取りに行ったアドレスの配列を返す関数
 */
export function describeScreenImports(
  site: string,
  base: () => SheetData,
  sheetUrl: string,
  dataUrl: string,
  answerWith: (sheet: SheetData) => string[] = answerFetchWith
): void {
  describe(`${site}のシートを画面から取り込む（仕様書「取り込むシート」）`, () => {
    it.each<[string, string[]]>([
      [JSON.stringify(base()), []],
      [sheetUrl, [dataUrl]],
    ])('%.60s を貼ると、コマができる', async (pasted, dataUrls) => {
      const urls = answerWith(base());
      const { character } = await TestBed.inject(CharacterImportService).importFromText(pasted);
      onTestFinished(() => character?.destroy());

      expect(urls).toEqual(dataUrls);
      expect(pieceContentsOf(character!)).toEqual(pieceContentsOf(importSheetPiece(base(), dataUrls[0])));
    });
  });
}
