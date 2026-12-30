/** キャラクター保管所のデータの読み方。表は、列ごとに `<表>_<列>` の項目へ、行ごとの値の配列で入っている */
import { recordOf } from '@axe/core/util/stored-record';
import { toHalfWidth } from '@axe/core/util/string-util';
import { asString } from '@axe/domain/character/import/imported-character';
import { enclosed } from '@axe/domain/character/import/sheet-import-filled-text';
import type { SheetImportRecord, SheetImportSiteRecord } from '@axe/domain/character/import/sheet-import-site-record';

export class CharasheetRecord implements SheetImportSiteRecord {
  /**
   * シートのデータを、項目を取り出せる形で持つ。
   * @param raw JSON を読んだ後のシートのデータ
   */
  constructor(private readonly raw: unknown) {}

  /**
   * 項目の値を半角にして取り出す。
   * @param item 項目の名前
   * @returns 項目の値。項目がなければ空の文字
   */
  text(item: string): string {
    return toHalfWidth(asString(this.valueAt(item)));
  }

  /**
   * 表の行を全部取り出す。行の数は、名前の列の長さ。
   * @param table 表の名前
   * @returns 表の行。名前の列がなければ空の配列
   */
  rows(table: string): SheetImportRecord[] {
    return this.columnOf(`${table}_name`).map((_, index) => ({
      text: (column) => toHalfWidth(asString(this.columnOf(`${table}_${column}`)[index])),
    }));
  }

  /**
   * シートの番号から、シートの表示画面のアドレスを作る。
   * @returns 表示画面のアドレス。番号がなければ空の文字
   */
  sheetUrl(): string {
    return enclosed('https://charasheet.vampire-blood.net/', this.text('data_id'));
  }

  /**
   * キャラクターの名前を、書かれた文字のまま取り出す。
   * @returns キャラクターの名前。なければ空の文字
   */
  name(): string {
    return asString(this.valueAt('pc_name'));
  }

  /**
   * 発言の色の代わりに、空の文字を返す。保管所のシートには発言の色がない。
   * @returns 空の文字
   */
  color(): string {
    return '';
  }

  /**
   * 項目の値を、データに入っている形のまま取り出す。
   * @param item 項目の名前
   * @returns 項目の値。項目がなければ undefined
   */
  private valueAt(item: string): unknown {
    return recordOf(this.raw)?.[item];
  }

  /**
   * 項目の値を配列として取り出す。
   * @param item 項目の名前
   * @returns 項目の値。配列でなければ空の配列
   */
  private columnOf(item: string): unknown[] {
    const column = this.valueAt(item);
    return Array.isArray(column) ? column : [];
  }
}
