/**
 * 倉庫の記録。
 *
 * キャラクターシート倉庫が出す入れ子のデータを、項目の道筋（点で区切った名前）でたどってシートの値を取り出し、
 * 表（配列）を行を飛ばさずに行の記録の並びとして取り出す。名前のシートの値と、取ってきたアドレスの鍵も読み、
 * 取り出す値を全部読み替えた記録も作る。ゲームのルールとアックスの書き方と半角への読み替えは持たない。
 */
import {
  type SheetImportRecord,
  type SheetImportSiteRecord,
  type SheetValueConversion,
  sheetValueOf,
} from '@axe/domain/character/import/sheet-import-site-record';

/** 倉庫の記録。生のデータを隠し、項目の道筋でシートの値を取り出す */
export class AppspotRecord implements SheetImportSiteRecord<AppspotRecord> {
  /**
   * 倉庫のデータを記録として持つ。オブジェクトでないデータの記録は、どの道筋にも項目がない。
   *
   * @param raw 倉庫のデータか、その中の値（JSON を読んだもの）。どんな値でもよい
   * @param fetchedUrl 取ってきたアドレス。ないときは undefined
   * @param conversion 取り出す値にかける読み替え。既定は読み替えない
   */
  constructor(
    private readonly raw: unknown,
    private readonly fetchedUrl?: string,
    private readonly conversion: SheetValueConversion = (sheetValue) => sheetValue
  ) {}

  /**
   * 項目の道筋でシートの値を取り出し、読み替えて返す。
   *
   * @param path 項目の道筋。点で区切った名前（例: `base.name`）
   * @returns 読み替えたシートの値。項目がないときと、値が文字でも有限の数でもないときは空の文字を読み替えたもの
   */
  text(path: string): string {
    return this.conversion(sheetValueOf(this.valueAt(path)));
  }

  /**
   * 項目の道筋に項目があるかを見る。値は問わない。
   *
   * @param path 項目の道筋
   * @returns 項目があれば true。途中の項目がないときと、途中の値が配列でないオブジェクトでないときは false
   */
  has(path: string): boolean {
    // JSON を読んだデータに undefined の値はないので、undefined になるのは項目がないときだけ
    return this.valueAt(path) !== undefined;
  }

  /**
   * 項目の道筋の表の行を、行の記録の並びとして取り出す。どの行も飛ばさない。行の記録は同じ読み替えをかける。
   *
   * @param path 項目の道筋
   * @returns 行の記録の並び（表の順）。表が配列でないときは空の並び
   */
  rows(path: string): SheetImportRecord[] {
    const table = this.valueAt(path);
    if (!Array.isArray(table)) return [];
    return table.map((row: unknown) => new AppspotRecord(row, undefined, this.conversion));
  }

  /**
   * 取ってきたアドレスの `key` の値を、読み替えて返す。
   *
   * @returns 読み替えた鍵。アドレスがないときと、アドレスとして読めないときと、`key` がないときは空の文字を読み替えたもの
   */
  key(): string {
    return this.conversion(keyParameterOf(this.fetchedUrl));
  }

  /**
   * 名前のシートの値として、項目 `base.name` の値を返す。
   *
   * @returns 項目 `base.name` の値を読み替えたもの
   */
  name(): string {
    return this.text('base.name');
  }

  /**
   * 発言の色のシートの値を返す。倉庫のデータに発言の色の元はない。
   *
   * @returns 空の文字
   */
  color(): string {
    return '';
  }

  /**
   * 同じデータと取ってきたアドレスから、取り出す値を全部読み替える記録を作る。読み替えはこの記録の読み替えに替える。
   *
   * @param conversion シートの値の読み替え
   * @returns 読み替えた値を返す記録
   */
  convertedBy(conversion: SheetValueConversion): AppspotRecord {
    return new AppspotRecord(this.raw, this.fetchedUrl, conversion);
  }

  /**
   * 項目の道筋をたどって、データの値を取り出す。
   *
   * @param path 項目の道筋。点で区切った名前
   * @returns データの値。途中の項目がないときと、途中の値が配列でないオブジェクトでないときは undefined
   */
  private valueAt(path: string): unknown {
    let current: unknown = this.raw;
    for (const key of path.split('.')) {
      // オブジェクトが元から持つ名前（`constructor` など）は、データの項目でないので読まない
      if (!isPlainObject(current) || !Object.hasOwn(current, key)) return undefined;
      current = current[key];
    }
    return current;
  }
}

/**
 * アドレスの `key` の値を、符号を戻して読む。
 *
 * @param url アドレス。ないときは undefined
 * @returns `key` の値。アドレスがないときと、アドレスとして読めないときと、`key` がないときは空の文字
 */
function keyParameterOf(url: string | undefined): string {
  if (url === undefined) return '';
  try {
    return new URL(url).searchParams.get('key') ?? '';
  } catch {
    return '';
  }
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
