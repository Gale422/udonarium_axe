/** キャラクターシート倉庫のデータの読み方。項目は入れ子になっていて、点で区切ったパス（例: `base.name`）で指す */
import { recordOf } from '@axe/core/util/stored-record';
import { toHalfWidth } from '@axe/core/util/string-util';
import { asString } from '@axe/domain/character/import/imported-character';
import type { SheetImportRecord, SheetImportSiteRecord } from '@axe/domain/character/import/sheet-import-site-record';

export class AppspotRecord implements SheetImportSiteRecord {
  /**
   * シートのデータを、項目を取り出せる形で持つ。
   * @param raw JSON を読んだ後のシートのデータ
   * @param fetchedUrl データを取ってきたアドレス
   */
  constructor(
    private readonly raw: unknown,
    private readonly fetchedUrl?: string
  ) {}

  /**
   * 項目の値を半角にして取り出す。
   * @param path 項目のパス
   * @returns 項目の値。項目がなければ空の文字
   */
  text(path: string): string {
    return toHalfWidth(asString(this.valueAt(path)));
  }

  /**
   * 項目があるかを見る。値は問わない。
   * @param path 項目のパス
   * @returns 項目があれば true
   */
  has(path: string): boolean {
    return this.valueAt(path) !== undefined;
  }

  /**
   * 表の行を全部取り出す。
   * @param path 表のパス
   * @returns 表の行。表がなければ空の配列
   */
  rows(path: string): SheetImportRecord[] {
    const table = this.valueAt(path);
    return Array.isArray(table) ? table.map((row: unknown) => new AppspotRecord(row)) : [];
  }

  /**
   * 取ってきたアドレスから、シートの鍵を読む。
   * @returns シートの鍵。アドレスか鍵がなければ空の文字
   * @throws {TypeError} 取ってきたアドレスが、アドレスの形でないとき
   */
  key(): string {
    if (!this.fetchedUrl) return '';
    return new URL(this.fetchedUrl).searchParams.get('key') ?? '';
  }

  /**
   * キャラクターの名前を、書かれた文字のまま取り出す。
   * @returns キャラクターの名前。なければ空の文字
   */
  name(): string {
    return asString(this.valueAt('base.name'));
  }

  /**
   * 発言の色の代わりに、空の文字を返す。倉庫のシートには発言の色がない。
   * @returns 空の文字
   */
  color(): string {
    return '';
  }

  /**
   * 項目の値を、データに入っている形のまま取り出す。
   * @param path 項目のパス
   * @returns 項目の値。項目がなければ undefined
   */
  private valueAt(path: string): unknown {
    return path.split('.').reduce<unknown>((value, key) => recordOf(value)?.[key], this.raw);
  }
}
