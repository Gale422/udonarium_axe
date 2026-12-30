/** 項目の名前と値の組だけを並べたデータの読み方。表の項目の名前は、表の名前と行の番号と列の名前をつないだもの */
import { recordOf } from '@axe/core/util/stored-record';
import { toHalfWidth } from '@axe/core/util/string-util';
import { asString } from '@axe/domain/character/import/imported-character';
import type { SheetImportRecord } from '@axe/domain/character/import/sheet-import-site-record';

export class NumberedItemRecord implements SheetImportRecord {
  /**
   * シートのデータを、項目を取り出せる形で持つ。
   * @param raw JSON を読んだ後のシートのデータ
   * @param decode データの値を、シートに書かれた文字に戻す関数
   * @param prefix 読む項目の名前の、共通の先頭の部分
   */
  constructor(
    private readonly raw: unknown,
    private readonly decode: (value: string) => string,
    private readonly prefix = ''
  ) {}

  /**
   * 項目の値を、シートに書かれた文字に戻し、半角にして取り出す。
   * @param item 項目の名前から、共通の先頭の部分を除いたもの
   * @returns 項目の値。項目がなければ空の文字
   */
  text(item: string): string {
    return toHalfWidth(this.writtenText(item));
  }

  /**
   * 表の行を、1 番から行の数まで取り出す。
   * @param table 表の名前
   * @param countItems 行の数の項目の名前。値のある最初の項目を使う
   * @returns 表の行。行の数の項目に値がなければ空の配列
   */
  rows(table: string, countItems: readonly string[] = [`${table}Num`]): NumberedItemRecord[] {
    const count = countItems.map((item) => this.text(item)).find((value) => value !== '');
    return Array.from(
      { length: Number(count ?? 0) },
      (_, index) => new NumberedItemRecord(this.raw, this.decode, `${this.prefix}${table}${index + 1}`)
    );
  }

  /**
   * 項目の値を、シートに書かれた文字に戻して取り出す。
   * @param item 項目の名前から、共通の先頭の部分を除いたもの
   * @returns 項目の値。項目がなければ空の文字
   */
  protected writtenText(item: string): string {
    return this.decode(asString(recordOf(this.raw)?.[`${this.prefix}${item}`]));
  }
}
