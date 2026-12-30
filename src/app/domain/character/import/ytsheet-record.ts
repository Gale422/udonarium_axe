/** ゆとシートのデータの読み方 */
import { decodeEntityReference } from '@axe/core/util/xml-util';
import { NumberedItemRecord } from '@axe/domain/character/import/numbered-item-record';
import type { SheetImportSiteRecord } from '@axe/domain/character/import/sheet-import-site-record';

export class YtsheetRecord extends NumberedItemRecord implements SheetImportSiteRecord {
  /**
   * シートのデータを、項目を取り出せる形で持つ。
   * @param raw JSON を読んだ後のシートのデータ
   */
  constructor(raw: unknown) {
    super(raw, decodeYtsheetHtml);
  }

  /**
   * シートのアドレスを取り出す。
   * @returns シートのアドレス。なければ空の文字
   */
  sheetUrl(): string {
    return this.text('sheetURL');
  }

  /**
   * 項目 `namePlate` と `characterName` のうち、空でない最初の値を、書かれた文字のまま取り出す。
   * @returns コマの名前にする値。どちらも空なら空の文字
   */
  name(): string {
    return this.writtenText('namePlate') || this.writtenText('characterName');
  }

  /**
   * 項目 `nameColor` の値を、書かれた文字のまま取り出す。
   * @returns 発言の色にする値。なければ空の文字
   */
  color(): string {
    return this.writtenText('nameColor');
  }
}

/**
 * ゆとシートと同じ順で、HTML の文字参照を元の文字に、`<br>` を改行に戻す。
 * @param raw データの値
 * @returns シートに書かれた文字
 */
function decodeYtsheetHtml(raw: string): string {
  return decodeEntityReference(raw.replace(/&amp;/g, '&').replace(/&lt;br&gt;/gi, '\n'));
}
