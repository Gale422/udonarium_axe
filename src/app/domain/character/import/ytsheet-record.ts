/**
 * ゆとシートの記録。
 *
 * ゆとシートが出すデータ（`mode=json`）から、項目名でシートの値を取り出し、番号の付いた項目の表を、
 * 1 から行の数までの行の記録の並びとして取り出す。シートの値は、データの値を文字にし、シートのアドレスのほかは
 * HTML の書き方を戻したもの。名前と発言の色とシートのアドレスのシートの値も読み、
 * 取り出す値を全部読み替えた記録も作る。ゲームのルールとアックスの書き方と半角への読み替えは持たない。
 */
import { decodeEntityReference } from '@axe/core/util/xml-util';
import {
  type SheetImportRecord,
  type SheetImportSiteRecord,
  type SheetValueConversion,
  sheetValueOf,
} from '@axe/domain/character/import/sheet-import-site-record';
import { isIntegerNumber } from '@axe/domain/character/import/sheet-number';

/** ゆとシートの改行の書き方 */
const LINE_BREAK = /&lt;br&gt;/gi;

/** ゆとシートの記録。生のデータを隠し、項目名でシートの値を取り出す */
export class YtsheetRecord implements SheetImportSiteRecord<YtsheetRecord> {
  /**
   * ゆとシートのデータを記録として持つ。配列でないオブジェクトでないデータの記録は、どの項目もない。
   *
   * @param raw ゆとシートのデータ（JSON を読んだもの）。どんな値でもよい
   * @param conversion 取り出す値にかける読み替え。既定は読み替えない
   */
  constructor(
    private readonly raw: unknown,
    private readonly conversion: SheetValueConversion = (sheetValue) => sheetValue
  ) {}

  /**
   * 項目名でシートの値を取り出し、読み替えて返す。シートの値は、データの値を文字にして HTML の書き方を戻したもの。
   * 前後の空白は除かない。
   *
   * @param item 項目名
   * @returns 読み替えたシートの値。項目がないときと、値が文字でも有限の数でもないときは空の文字を読み替えたもの
   */
  text(item: string): string {
    return this.conversion(decodeYtsheetHtml(sheetValueOf(this.itemValueOf(item))));
  }

  /**
   * 番号の付いた項目の表を、1 から行の数までの行の記録の並びとして取り出す。どの行も飛ばさない。
   * 行の数は、行の数の項目を順に見て、この記録が返す値が最初に整数になる項目の値。行の記録は同じ読み替えをかける。
   *
   * @param prefix 表の項目名の頭（例: `skill`）。行の記録は `<頭><番号><列の名前>` の項目を読む
   * @param countItems 行の数の項目名（見る順）
   * @returns 行の記録の並び（番号の順）。どの項目の値も整数でないときと、行の数が 1 より小さいときは空の並び
   * @throws {RangeError} 行の数が並びの長さの上限を超えるとき
   */
  rows(prefix: string, countItems: readonly string[]): SheetImportRecord[] {
    const count = countItems.map((item) => this.text(item)).find((value) => isIntegerNumber(value));
    if (count === undefined) return [];
    // Array.from は 0 より小さい長さを 0 とみなすので、1 より小さい行の数は空の並びになる
    return Array.from({ length: Number(count) }, (_, index) => ({
      text: (column: string) => this.text(`${prefix}${index + 1}${column}`),
    }));
  }

  /**
   * シートのアドレスのシートの値として、項目 `sheetURL` の値を、HTML の書き方を戻さずに読み替えて返す。
   *
   * @returns 項目 `sheetURL` の値を文字にして読み替えたもの。項目がないときと、値が文字でも有限の数でもないときは
   *   空の文字を読み替えたもの
   */
  sheetUrl(): string {
    // ゆとシートが作るアドレスの値は HTML の書き方になっていないので戻さない
    return this.conversion(sheetValueOf(this.itemValueOf('sheetURL')));
  }

  /**
   * 名前のシートの値を返す。表示名（`namePlate`）が空の文字でなければ表示名、空の文字ならキャラクター名（`characterName`）。
   *
   * @returns 表示名かキャラクター名の値を読み替えたもの
   */
  name(): string {
    const plate = this.text('namePlate');
    return plate === '' ? this.text('characterName') : plate;
  }

  /**
   * 発言の色のシートの値として、発言者色（`nameColor`）の値を返す。
   *
   * @returns 項目 `nameColor` の値を読み替えたもの
   */
  color(): string {
    return this.text('nameColor');
  }

  /**
   * 同じデータから、取り出す値を全部読み替える記録を作る。読み替えはこの記録の読み替えに替える。
   *
   * @param conversion シートの値の読み替え
   * @returns 読み替えた値を返す記録
   */
  convertedBy(conversion: SheetValueConversion): YtsheetRecord {
    return new YtsheetRecord(this.raw, conversion);
  }

  /**
   * 項目名でデータの値を取り出す。
   *
   * @param item 項目名
   * @returns データの値。データが配列でないオブジェクトでないときと、項目がないときは undefined
   */
  private itemValueOf(item: string): unknown {
    // オブジェクトが元から持つ名前（`constructor` など）は、データの項目でないので読まない
    return isPlainObject(this.raw) && Object.hasOwn(this.raw, item) ? this.raw[item] : undefined;
  }
}

/**
 * HTML の書き方を戻す。
 *
 * `&amp;` を戻してから改行の書き方を改行にし（手で「&lt;br&gt;」と書いた所も改行になる）、
 * 最後に、`&quot;` と、残りの `&lt;` などの XML の書き方と番号の書き方を、まとめて戻す。
 * `&hearts;` のような HTML だけの名前の書き方は戻さない。
 *
 * @param raw ゆとシートのデータの文字（HTML の書き方のまま）
 * @returns HTML の書き方を戻した文字
 */
function decodeYtsheetHtml(raw: string): string {
  // `&amp;` と改行の書き方の順は、ゆとシートと同じ。ゆとシートは `&quot;` を改行の前に戻すが、
  // `"` は改行の書き方にかからないので、最後にまとめて戻しても結果は同じ。
  // HTML だけの名前の書き方を戻さないのは、戻すための表が、アックスの起動時に読む量を増やすため
  return decodeEntityReference(raw.replace(/&amp;/g, '&').replace(LINE_BREAK, '\n'));
}

/**
 * 値が、配列でないオブジェクトかを見る。
 *
 * @param value 値
 * @returns 配列でないオブジェクトなら true
 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value != null && typeof value === 'object' && !Array.isArray(value);
}
