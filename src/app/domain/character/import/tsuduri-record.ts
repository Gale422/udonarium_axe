/** つづりのデータの読み方 */
import { decodeEntityReference } from '@axe/core/util/xml-util';
import { NumberedItemRecord } from '@axe/domain/character/import/numbered-item-record';
import type { SheetImportSiteRecord } from '@axe/domain/character/import/sheet-import-site-record';

export class TsuduriRecord extends NumberedItemRecord implements SheetImportSiteRecord {
  /**
   * シートのデータを、項目を取り出せる形で持つ。
   * @param raw JSON を読んだ後のシートのデータ
   */
  constructor(raw: unknown) {
    super(raw, decodeTsuduriHtml);
  }

  /**
   * シートのアドレスを取り出す。
   * @returns シートのアドレス。なければ空の文字
   */
  sheetUrl(): string {
    return this.text('sheetURL');
  }

  /**
   * 項目 `namePlate` と `characterName` と `aka` のうち、空でない最初の値を、書かれた文字のまま取り出す。
   * @returns コマの名前にする値。どれも空なら空の文字
   */
  name(): string {
    return this.writtenText('namePlate') || this.writtenText('characterName') || this.writtenText('aka');
  }

  /**
   * 項目 `nameColor` の値の、最初の `,` より前を、書かれた文字のまま取り出す。
   * @returns 発言の色にする値。なければ空の文字
   */
  color(): string {
    return this.writtenText('nameColor').split(',')[0];
  }
}

/**
 * `<br>` を改行に、HTML の文字参照を元の文字に戻す。
 * @param raw データの値
 * @returns シートに書かれた文字
 */
function decodeTsuduriHtml(raw: string): string {
  // 戻した文字をもう一度戻すと、シートに書かれた `&lt;` などの文字まで変わるので、1 回だけ戻す
  return decodeEntityReference(raw.replace(/&lt;br&gt;/g, '\n'));
}
