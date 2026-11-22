/**
 * 倉庫の記録。
 *
 * キャラクターシート倉庫が出す入れ子のデータ。項目の道筋（点で区切った名前）でたどって、値を文字として取り出し、
 * 表（配列）を行の記録の並びとして取り出す。値が全部空の記録を見分ける。
 * システムの項目の意味、ルール、アックスの書き方は持たない。
 */
import { asString } from '@axe/domain/character/import/imported-character';

/** 倉庫の記録。生のデータを隠し、項目の道筋で値を取り出す */
export class AppspotRecord {
  /**
   * 倉庫のデータ（の一部）を、記録として持つ。オブジェクトでない値の記録は、どの道筋にも値がない。
   *
   * @param raw 倉庫のデータか、その中のオブジェクト（JSON を読んだもの）
   */
  constructor(private readonly raw: unknown) {}

  /**
   * 項目の道筋をたどって、値を取り出す。
   *
   * @param path 項目の道筋。点で区切った名前（例: `base.name`）
   * @returns 値。途中の項目がないか、オブジェクトでないときは undefined
   */
  valueAt(path: string): unknown {
    let current: unknown = this.raw;
    for (const key of path.split('.')) {
      // オブジェクトが元から持つ名前（`constructor` など）は、データの項目でないので読まない
      if (!isPlainObject(current) || !Object.hasOwn(current, key)) return undefined;
      current = current[key];
    }
    return current;
  }

  /**
   * 項目の道筋に値がないかを見る。項目がないか、値が null か空の文字なら、値がない。
   *
   * @param path 項目の道筋
   * @returns 値がなければ true
   */
  isMissing(path: string): boolean {
    return isMissingValue(this.valueAt(path));
  }

  /**
   * 項目の道筋の値を、書かれたままの文字として取り出す。有限の数の値も文字にする。
   *
   * @param path 項目の道筋
   * @returns 値の文字。ないときと、文字でも有限の数でもないときは空
   */
  text(path: string): string {
    return asString(this.valueAt(path));
  }

  /**
   * 項目の道筋に、オブジェクトがあるかを見る。
   *
   * @param path 項目の道筋
   * @returns オブジェクト（配列でないもの）があれば true
   */
  hasObjectAt(path: string): boolean {
    return isPlainObject(this.valueAt(path));
  }

  /**
   * 項目の道筋の表の行を、記録の並びとして取り出す。オブジェクトでない行は除く。
   *
   * @param path 項目の道筋
   * @returns 行の記録の並び（表の順）。表が配列でないときは空
   */
  rows(path: string): AppspotRecord[] {
    const table = this.valueAt(path);
    if (!Array.isArray(table)) return [];
    return table.filter(isPlainObject).map((row) => new AppspotRecord(row));
  }

  /**
   * 記録の値が全部空かを見る。値がない（null・ない・空の文字）ものを空とし、入れ子のオブジェクトと配列の中も見る。
   *
   * @returns 値が全部空なら true
   */
  isBlank(): boolean {
    return isBlankValue(this.raw);
  }
}

/**
 * 値がないかを見る。
 *
 * @param value 値
 * @returns null・undefined・空の文字なら true
 */
function isMissingValue(value: unknown): boolean {
  return value == null || value === '';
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

/**
 * 値が空かを見る。値がないものは空で、オブジェクトと配列は、中の値が全部空なら空。
 *
 * @param value 値
 * @returns 空なら true
 */
function isBlankValue(value: unknown): boolean {
  if (isMissingValue(value)) return true;
  if (Array.isArray(value)) return value.every(isBlankValue);
  if (isPlainObject(value)) return Object.values(value).every(isBlankValue);
  return false;
}
